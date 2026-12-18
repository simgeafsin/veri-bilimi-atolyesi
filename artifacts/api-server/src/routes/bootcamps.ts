import { Router, type IRouter, type Request, type Response } from "express";
import {
  CreateBootcampBody,
  CreateBootcampResponse,
  DeleteBootcampParams,
  ListCommunityBootcampsResponse,
  ListMyBootcampsResponse,
  UpdateBootcampStatusBody,
  UpdateBootcampStatusParams,
  UpdateBootcampStatusResponse,
} from "@workspace/api-zod";
import type { AuthError as AuthErrorResponse } from "@workspace/api-zod";
import { type BootcampStatus, type User } from "@workspace/db";
import {
  createUserBootcamp,
  deleteUserBootcamp,
  listCommunityBootcamps,
  listUserBootcamps,
  SupabaseIntegrationError,
  updateUserBootcampStatus,
} from "../lib/supabase-bootcamps";
import { getSignedInUser } from "./auth";

const router: IRouter = Router();

function errorBody(error: string): AuthErrorResponse {
  return { error };
}

async function requireUser(req: Request, res: Response): Promise<User | null> {
  const user = await getSignedInUser(req, res);
  if (!user) {
    res.status(401).json(errorBody("Giriş yapmanız gerekiyor."));
    return null;
  }
  return user;
}

function respondToStorageError(
  error: unknown,
  req: Request,
  res: Response,
): boolean {
  if (!(error instanceof SupabaseIntegrationError)) return false;

  req.log.error(
    { status: error.status, code: error.code },
    "Supabase bootcamp storage request failed",
  );

  const tableMissing = error.status === 404 || error.code === "PGRST205";
  const credentialRejected = error.status === 401 || error.status === 403;
  const status = tableMissing || error.status === 503 || credentialRejected ? 503 : 502;
  const message = tableMissing
    ? "Supabase tablosu hazır değil. Önce supabase/bootcamp-tracking.sql dosyasını çalıştırın."
    : credentialRejected
      ? "Supabase anahtarları doğrulanamadı. Secrets ayarlarını kontrol edin."
      : error.status === 503
        ? "Supabase yapılandırması eksik veya geçersiz."
        : "Supabase hizmetine ulaşılamadı. Lütfen daha sonra yeniden deneyin.";

  res.status(status).json(errorBody(message));
  return true;
}

router.get("/bootcamps", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const records = await listUserBootcamps(user.id);
    res.json(ListMyBootcampsResponse.parse(records));
  } catch (error) {
    if (!respondToStorageError(error, req, res)) throw error;
  }
});

router.get("/bootcamps/community", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const records = await listCommunityBootcamps();
    res.json(ListCommunityBootcampsResponse.parse(records));
  } catch (error) {
    if (!respondToStorageError(error, req, res)) throw error;
  }
});

router.post("/bootcamps", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;

  const parsed = CreateBootcampBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorBody("Bootcamp bilgilerini kontrol edin."));
    return;
  }

  const bootcampName = parsed.data.bootcampName.trim();
  const company = parsed.data.company.trim();
  if (!bootcampName || !company) {
    res.status(400).json(errorBody("Bootcamp adı ve kurum zorunludur."));
    return;
  }

  try {
    const record = await createUserBootcamp(user.id, {
      bootcampName,
      company,
      status: parsed.data.status as BootcampStatus,
    });

    if (!record) {
      res.status(502).json(errorBody("Supabase kayıt oluşturamadı."));
      return;
    }

    res.status(201).json(CreateBootcampResponse.parse(record));
  } catch (error) {
    if (!respondToStorageError(error, req, res)) throw error;
  }
});

router.patch("/bootcamps/:id", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;

  const params = UpdateBootcampStatusParams.safeParse(req.params);
  const parsed = UpdateBootcampStatusBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json(errorBody("Durum bilgisini kontrol edin."));
    return;
  }

  try {
    const record = await updateUserBootcampStatus(
      params.data.id,
      user.id,
      parsed.data.status as BootcampStatus,
    );

    if (!record) {
      res.status(404).json(errorBody("Kayıt bulunamadı."));
      return;
    }

    res.json(UpdateBootcampStatusResponse.parse(record));
  } catch (error) {
    if (!respondToStorageError(error, req, res)) throw error;
  }
});

router.delete("/bootcamps/:id", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;

  const params = DeleteBootcampParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorBody("Kayıt numarası geçersiz."));
    return;
  }

  try {
    const deleted = await deleteUserBootcamp(params.data.id, user.id);
    if (!deleted) {
      res.status(404).json(errorBody("Kayıt bulunamadı."));
      return;
    }

    res.sendStatus(204);
  } catch (error) {
    if (!respondToStorageError(error, req, res)) throw error;
  }
});

export default router;
