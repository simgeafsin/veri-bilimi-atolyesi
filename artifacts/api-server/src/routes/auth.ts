import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lt } from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import {
  GetCurrentUserResponse,
  LoginUserBody,
  LoginUserResponse,
  RegisterUserBody,
  RegisterUserResponse,
  RequestPasswordResetBody,
  RequestPasswordResetResponse,
} from "@workspace/api-zod";
import { authSessionsTable, db, usersTable, type User } from "@workspace/db";

const router: IRouter = Router();
const SESSION_COOKIE = "vdb_session";
const SESSION_DURATION_MS = 14 * 24 * 60 * 60 * 1000;
const PASSWORD_KEY_LENGTH = 64;
const scrypt = promisify(scryptCallback);
const resetMessage =
  "Bu adres kayıtlıysa şifre sıfırlama bağlantısı gönderdik.";
const dummyPasswordHash = createPasswordHash("not-a-real-user-password");

const cookieOptions = {
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax" as const,
  path: "/api",
};

function publicUser(user: User) {
  return {
    id: user.id,
    fullName: user.fullName,
    institution: user.institution,
    email: user.email,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase("en-US");
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function createPasswordHash(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derivedKey = (await scrypt(password, salt, PASSWORD_KEY_LENGTH)) as Buffer;
  return `scrypt$${salt.toString("hex")}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [algorithm, saltHex, keyHex] = storedHash.split("$");
  if (algorithm !== "scrypt" || !saltHex || !keyHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expectedKey = Buffer.from(keyHex, "hex");
  if (salt.length !== 16 || expectedKey.length !== PASSWORD_KEY_LENGTH) {
    return false;
  }

  const actualKey = (await scrypt(
    password,
    salt,
    PASSWORD_KEY_LENGTH,
  )) as Buffer;
  return timingSafeEqual(actualKey, expectedKey);
}

function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    signed: true,
    maxAge: SESSION_DURATION_MS,
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

async function createSession(userId: number, res: Response): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await db.delete(authSessionsTable).where(lt(authSessionsTable.expiresAt, new Date()));
  await db.insert(authSessionsTable).values({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });
  setSessionCookie(res, token);
}

export async function getSignedInUser(
  req: Request,
  res: Response,
): Promise<User | null> {
  const token = req.signedCookies?.[SESSION_COOKIE];
  if (typeof token !== "string" || token.length < 32) {
    clearSessionCookie(res);
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const [session] = await db
    .select()
    .from(authSessionsTable)
    .where(
      and(
        eq(authSessionsTable.tokenHash, tokenHash),
        gt(authSessionsTable.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!session) {
    clearSessionCookie(res);
    return null;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, session.userId))
    .limit(1);

  if (!user) {
    clearSessionCookie(res);
    return null;
  }

  return user;
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.consent) {
    res.status(400).json({ error: "Invalid registration details." });
    return;
  }

  const input = parsed.data;
  const email = normalizeEmail(input.email);
  const [existingUser] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existingUser) {
    res.status(409).json({
      error: "Account could not be created. Check the details and try again.",
    });
    return;
  }

  const passwordHash = await createPasswordHash(input.password);
  try {
    const [user] = await db
      .insert(usersTable)
      .values({
        fullName: input.fullName.trim(),
        institution: input.institution.trim(),
        email,
        passwordHash,
        consentAt: new Date(),
      })
      .returning();

    if (!user) {
      res.status(500).json({ error: "Account could not be created." });
      return;
    }

    await createSession(user.id, res);
    res.status(201).json(RegisterUserResponse.parse(publicUser(user)));
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
    if (code === "23505") {
      res.status(409).json({
        error: "Account could not be created. Check the details and try again.",
      });
      return;
    }
    throw error;
  }
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(401).json({ error: "E-posta veya şifre hatalı." });
    return;
  }

  const email = normalizeEmail(parsed.data.email);
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  const hashToCheck = user?.passwordHash ?? (await dummyPasswordHash);
  const accepted = await verifyPassword(parsed.data.password, hashToCheck);
  if (!user || !accepted) {
    res.status(401).json({ error: "E-posta veya şifre hatalı." });
    return;
  }

  await createSession(user.id, res);
  res.json(LoginUserResponse.parse(publicUser(user)));
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const user = await getSignedInUser(req, res);
  res.json(
    GetCurrentUserResponse.parse({
      user: user ? publicUser(user) : null,
    }),
  );
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const token = req.signedCookies?.[SESSION_COOKIE];
  if (typeof token === "string") {
    await db
      .delete(authSessionsTable)
      .where(eq(authSessionsTable.tokenHash, hashSessionToken(token)));
  }
  clearSessionCookie(res);
  res.sendStatus(204);
});

router.post("/auth/forgot-password", async (req, res): Promise<void> => {
  // Keep the response identical for every address. Email delivery is intentionally
  // inactive until a mail provider is connected and configured.
  RequestPasswordResetBody.safeParse(req.body);
  res.json(RequestPasswordResetResponse.parse({ message: resetMessage }));
});

export default router;
