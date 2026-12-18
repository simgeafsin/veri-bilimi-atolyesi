import type { BootcampStatus } from "@workspace/db";

const TABLE = "app_bootcamp_tracking";
const SELECT_COLUMNS = "id,bootcamp_name,company,status,created_at";
const VALID_STATUSES: readonly string[] = [
  "Başvuruldu",
  "Devam Ediyor",
  "Mezun",
];

type SupabaseRow = {
  id: number;
  bootcamp_name: string;
  company: string;
  status: string;
  created_at: string;
};

export type BootcampRecord = {
  id: number;
  bootcampName: string;
  company: string;
  status: BootcampStatus;
  createdAt: string;
};

export class SupabaseIntegrationError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "SupabaseIntegrationError";
  }
}

function getConfig(): {
  restUrl: string;
  publishableKey: string;
  serviceRoleKey: string;
} {
  const projectUrl = process.env["SUPABASE_URL"];
  const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const usesNewSecretKey = serviceRoleKey?.startsWith("sb_secret_") ?? false;

  if (
    !projectUrl ||
    !serviceRoleKey ||
    (!usesNewSecretKey && !publishableKey)
  ) {
    throw new SupabaseIntegrationError(
      "Supabase configuration is incomplete.",
      503,
      "configuration_missing",
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(projectUrl);
  } catch {
    throw new SupabaseIntegrationError(
      "Supabase project URL is invalid.",
      503,
      "configuration_invalid",
    );
  }

  const isLocalHttp =
    parsedUrl.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(parsedUrl.hostname);
  if (
    (parsedUrl.protocol !== "https:" && !isLocalHttp) ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new SupabaseIntegrationError(
      "Supabase project URL is invalid.",
      503,
      "configuration_invalid",
    );
  }

  return {
    restUrl: `${parsedUrl.origin}/rest/v1/${TABLE}`,
    publishableKey: publishableKey ?? "",
    serviceRoleKey,
  };
}

async function requestRows(
  query: URLSearchParams,
  options: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: object } = {},
): Promise<SupabaseRow[]> {
  const config = getConfig();
  const method = options.method ?? "GET";
  const usesNewSecretKey = config.serviceRoleKey.startsWith("sb_secret_");
  const headers = new Headers({ Accept: "application/json" });

  if (usesNewSecretKey) {
    // Current Supabase secret keys are not JWTs; send them only as API keys.
    headers.set("apikey", config.serviceRoleKey);
  } else {
    // Legacy service_role keys are JWTs paired with the project's anon key.
    headers.set("apikey", config.publishableKey);
    headers.set("Authorization", `Bearer ${config.serviceRoleKey}`);
  }

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (method !== "GET") {
    headers.set("Prefer", "return=representation");
  }

  let response: Response;
  try {
    response = await fetch(`${config.restUrl}?${query.toString()}`, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new SupabaseIntegrationError(
      "Could not connect to Supabase.",
      502,
      "network_error",
    );
  }

  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : [];
  } catch {
    payload = undefined;
  }

  if (!response.ok) {
    const errorPayload =
      payload && typeof payload === "object"
        ? (payload as { code?: unknown })
        : undefined;
    throw new SupabaseIntegrationError(
      "Supabase rejected the bootcamp request.",
      response.status,
      typeof errorPayload?.code === "string"
        ? errorPayload.code
        : undefined,
    );
  }

  if (!Array.isArray(payload)) {
    throw new SupabaseIntegrationError(
      "Supabase returned an unexpected response.",
      502,
      "invalid_response",
    );
  }

  return payload as SupabaseRow[];
}

function mapRow(row: SupabaseRow): BootcampRecord {
  const id = Number(row.id);
  if (
    !Number.isSafeInteger(id) ||
    typeof row.bootcamp_name !== "string" ||
    typeof row.company !== "string" ||
    typeof row.status !== "string" ||
    !VALID_STATUSES.includes(row.status) ||
    typeof row.created_at !== "string" ||
    Number.isNaN(Date.parse(row.created_at))
  ) {
    throw new SupabaseIntegrationError(
      "Supabase returned an invalid bootcamp record.",
      502,
      "invalid_record",
    );
  }

  return {
    id,
    bootcampName: row.bootcamp_name,
    company: row.company,
    status: row.status as BootcampStatus,
    createdAt: row.created_at,
  };
}

export async function listUserBootcamps(userId: number): Promise<BootcampRecord[]> {
  const query = new URLSearchParams({
    select: SELECT_COLUMNS,
    user_id: `eq.${userId}`,
    order: "created_at.desc",
    limit: "100",
  });
  const rows = await requestRows(query);
  return rows.map(mapRow);
}

export async function listCommunityBootcamps(): Promise<BootcampRecord[]> {
  const query = new URLSearchParams({
    select: SELECT_COLUMNS,
    order: "created_at.desc",
    limit: "100",
  });
  const rows = await requestRows(query);
  return rows.map(mapRow);
}

export async function createUserBootcamp(
  userId: number,
  input: { bootcampName: string; company: string; status: BootcampStatus },
): Promise<BootcampRecord | null> {
  const query = new URLSearchParams({ select: SELECT_COLUMNS });
  const rows = await requestRows(query, {
    method: "POST",
    body: {
      user_id: userId,
      bootcamp_name: input.bootcampName,
      company: input.company,
      status: input.status,
    },
  });
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function updateUserBootcampStatus(
  id: number,
  userId: number,
  status: BootcampStatus,
): Promise<BootcampRecord | null> {
  const query = new URLSearchParams({
    select: SELECT_COLUMNS,
    id: `eq.${id}`,
    user_id: `eq.${userId}`,
  });
  const rows = await requestRows(query, {
    method: "PATCH",
    body: { status },
  });
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteUserBootcamp(
  id: number,
  userId: number,
): Promise<boolean> {
  const query = new URLSearchParams({
    select: "id",
    id: `eq.${id}`,
    user_id: `eq.${userId}`,
  });
  const rows = await requestRows(query, { method: "DELETE" });
  return rows.length > 0;
}
