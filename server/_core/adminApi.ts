import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import { and, count, desc, eq, gt } from "drizzle-orm";
import { DEFAULT_SITE_CONTENT, type SiteContent } from "../../shared/site";
import { adminSessions, adminUsers, communityComments, communityHearts, siteSettings } from "../../drizzle/schema";
import { getDb } from "../db";

const scrypt = promisify(scryptCallback);
const COOKIE_NAME = "alto_refugio_admin_session";
const SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_BODY_CHARS = 8192;
const ALLOWED_KEYS = Object.keys(DEFAULT_SITE_CONTENT) as (keyof SiteContent)[];
const LOGIN_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; startedAt: number }>();
const commentAttempts = new Map<string, { count: number; startedAt: number }>();

type AdminIdentity = { id: number; email: string };
type AdminSession = { sessionToken: string; sessionHash: string; admin: AdminIdentity };

function sendError(res: Response, status: number, message: string) {
  res.status(status).json({ error: message });
}

function safeErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^[A-Z0-9_]{1,40}$/.test(code) ? code : "UNKNOWN";
}

function asyncRoute(handler: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch((error) => {
      console.error(`[Admin API] request failed (${safeErrorCode(error)})`);
      if (!res.headersSent) sendError(res, 500, "Não foi possível concluir esta operação. Tente novamente.");
    });
  };
}

function constantTimeTextEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) {
    const dummy = Buffer.alloc(a.length);
    timingSafeEqual(a, dummy);
    return false;
  }
  return timingSafeEqual(a, b);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function csrfFor(token: string): string {
  return createHmac("sha256", token).update("alto-refugio-admin-csrf-v1").digest("hex");
}

function readCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

function setSessionCookie(res: Response, token: string) {
  const maxAge = Math.floor(SESSION_MS / 1000);
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None`);
}

function clearSessionCookie(res: Response) {
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None`);
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function readPassword(value: unknown): string | null {
  if (typeof value !== "string" || value.length < 12 || value.length > 256) return null;
  return value;
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, saltHex, expectedHex] = encoded.split("$");
  if (algorithm !== "scrypt" || !/^[a-f0-9]{32}$/.test(saltHex ?? "") || !/^[a-f0-9]{128}$/.test(expectedHex ?? "")) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length) as Buffer;
  return timingSafeEqual(actual, expected);
}

function throttleKey(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

function isThrottled(req: Request): boolean {
  const now = Date.now();
  const key = throttleKey(req);
  for (const [entryKey, value] of loginAttempts) {
    if (now - value.startedAt >= LOGIN_WINDOW_MS) loginAttempts.delete(entryKey);
  }
  const current = loginAttempts.get(key);
  return !!current && now - current.startedAt < LOGIN_WINDOW_MS && current.count >= LOGIN_LIMIT;
}

function recordLoginAttempt(req: Request, success: boolean) {
  const key = throttleKey(req);
  if (success) {
    loginAttempts.delete(key);
    return;
  }
  const now = Date.now();
  const current = loginAttempts.get(key);
  if (!current || now - current.startedAt >= LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, startedAt: now });
  } else {
    current.count += 1;
  }
}

async function getDbOrFail(res: Response) {
  const db = await getDb();
  if (!db) sendError(res, 503, "O painel ainda não está disponível. Tente novamente mais tarde.");
  return db;
}

async function getPublicContent(): Promise<SiteContent> {
  const db = await getDb();
  const content: SiteContent = { ...DEFAULT_SITE_CONTENT };
  if (!db) return content;
  const rows = await db.select().from(siteSettings);
  for (const row of rows) {
    if ((ALLOWED_KEYS as string[]).includes(row.settingKey)) content[row.settingKey as keyof SiteContent] = row.value;
  }
  return content;
}

async function resolveAdmin(req: Request, res: Response): Promise<AdminSession | null> {
  const token = readCookie(req, COOKIE_NAME);
  if (!token || token.length > 160) return null;
  const db = await getDb();
  if (!db) return null;
  const sessionHash = hashToken(token);
  const rows = await db.select().from(adminSessions)
    .where(and(eq(adminSessions.tokenHash, sessionHash), gt(adminSessions.expiresAt, new Date())))
    .limit(1);
  if (!rows.length) return null;
  const adminRows = await db.select({ id: adminUsers.id, email: adminUsers.email })
    .from(adminUsers).where(eq(adminUsers.id, rows[0].adminUserId)).limit(1);
  if (!adminRows.length) return null;
  return { sessionToken: token, sessionHash, admin: adminRows[0] };
}

const requireAdmin: RequestHandler = (req, res, next) => {
  void resolveAdmin(req, res)
    .then((session) => {
      if (!session) {
        sendError(res, 401, "Inicie sessão para aceder ao painel.");
        return;
      }
      res.locals.adminSession = session;
      next();
    })
    .catch((error) => {
      console.error(`[Admin API] authentication failed (${safeErrorCode(error)})`);
      sendError(res, 503, "O painel está temporariamente indisponível.");
    });
};

const requireCsrf: RequestHandler = (req, res, next) => {
  const session = res.locals.adminSession as AdminSession | undefined;
  const supplied = req.get("x-csrf-token") ?? "";
  if (!session || !constantTimeTextEqual(supplied, csrfFor(session.sessionToken))) {
    sendError(res, 403, "Pedido inválido. Actualize a página e tente novamente.");
    return;
  }
  next();
};

function validateContent(input: unknown): SiteContent | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const result = {} as SiteContent;
  const limits: Record<keyof SiteContent, number> = {
    siteName: 100,
    headline: 160,
    intro: 500,
    about: 2400,
    phone: 40,
    facebook: 240,
    instagram: 240,
    tiktok: 240,
    donationRecipient: 120,
    donationBank: 100,
    donationIban: 50,
    donationReference: 100,
  };
  for (const key of ALLOWED_KEYS) {
    const value = raw[key];
    if (typeof value !== "string" || value.trim().length > limits[key]) return null;
    result[key] = value.trim();
  }
  if (result.phone && !/^[+()0-9 .-]+$/.test(result.phone)) return null;
  const hosts: Partial<Record<keyof SiteContent, string[]>> = {
    facebook: ["facebook.com", "www.facebook.com"],
    instagram: ["instagram.com", "www.instagram.com"],
    tiktok: ["tiktok.com", "www.tiktok.com"],
  };
  for (const key of ["facebook", "instagram", "tiktok"] as const) {
    const value = result[key];
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || !hosts[key]?.includes(url.hostname.toLowerCase())) return null;
      result[key] = url.toString();
    } catch {
      return null;
    }
  }
  result.donationIban = result.donationIban.replace(/\s/g, "").toUpperCase();
  if (result.donationIban && !isValidIban(result.donationIban)) return null;
  return result;
}

function isValidIban(value: string): boolean {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(value)) return false;
  const rearranged = value.slice(4) + value.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const digits = char >= "A" && char <= "Z" ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1;
}

function visitorHash(value: unknown): string | null {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) return null;
  return hashToken(value.toLowerCase());
}

function canPostComment(req: Request): boolean {
  const key = throttleKey(req);
  const now = Date.now();
  for (const [attemptKey, current] of commentAttempts) {
    if (now - current.startedAt >= 60 * 60 * 1000) commentAttempts.delete(attemptKey);
  }
  const current = commentAttempts.get(key);
  if (current && now - current.startedAt < 60 * 60 * 1000 && current.count >= 4) return false;
  if (!current || now - current.startedAt >= 60 * 60 * 1000) commentAttempts.set(key, { count: 1, startedAt: now });
  else current.count += 1;
  return true;
}

function validateNewPassword(value: unknown): string | null {
  if (typeof value !== "string" || value.length < 12 || value.length > 256) return null;
  return value;
}

export function registerAdminApi(app: Express) {
  app.get("/api/site/content", asyncRoute(async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await getPublicContent());
  }));

  app.get("/api/community/comments", asyncRoute(async (_req, res) => {
    const db = await getDbOrFail(res);
    if (!db) return;
    const comments = await db.select({ id: communityComments.id, authorName: communityComments.authorName, body: communityComments.body, createdAt: communityComments.createdAt })
      .from(communityComments).where(eq(communityComments.status, "approved"))
      .orderBy(desc(communityComments.createdAt)).limit(100);
    res.setHeader("Cache-Control", "no-store");
    res.json({ comments });
  }));

  app.post("/api/community/comments", asyncRoute(async (req, res) => {
    if (!canPostComment(req)) {
      sendError(res, 429, "Já recebemos algumas mensagens deste dispositivo. Tente mais tarde.");
      return;
    }
    const inputBytes = Buffer.byteLength(JSON.stringify(req.body ?? {}), "utf8");
    const name = typeof req.body?.authorName === "string" ? req.body.authorName.trim() : "";
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    if (inputBytes > 1200 || name.length > 60 || body.length < 2 || body.length > 500) {
      sendError(res, 400, "Escreva uma mensagem com até 500 caracteres e um nome com até 60 caracteres.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.insert(communityComments).values({ authorName: name || "Visitante", body, status: "pending" });
    res.status(201).json({ success: true, message: "Obrigado. A tua mensagem será publicada depois de ser revista." });
  }));

  app.get("/api/community/hearts", asyncRoute(async (req, res) => {
    const db = await getDbOrFail(res);
    if (!db) return;
    const hash = visitorHash(req.query.visitor);
    const [total] = await db.select({ total: count() }).from(communityHearts);
    const existing = hash ? await db.select({ visitorHash: communityHearts.visitorHash }).from(communityHearts).where(eq(communityHearts.visitorHash, hash)).limit(1) : [];
    res.setHeader("Cache-Control", "no-store");
    res.json({ count: Number(total?.total ?? 0), liked: existing.length > 0 });
  }));

  app.post("/api/community/hearts", asyncRoute(async (req, res) => {
    const hash = visitorHash(req.body?.visitor);
    if (!hash) {
      sendError(res, 400, "Não foi possível identificar esta reacção. Actualize a página e tente novamente.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.insert(communityHearts).values({ visitorHash: hash }).onDuplicateKeyUpdate({ set: { visitorHash: hash } });
    const [total] = await db.select({ total: count() }).from(communityHearts);
    res.json({ count: Number(total?.total ?? 0), liked: true });
  }));

  app.delete("/api/community/hearts", asyncRoute(async (req, res) => {
    const hash = visitorHash(req.body?.visitor);
    if (!hash) {
      sendError(res, 400, "Não foi possível identificar esta reacção. Actualize a página e tente novamente.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.delete(communityHearts).where(eq(communityHearts.visitorHash, hash));
    const [total] = await db.select({ total: count() }).from(communityHearts);
    res.json({ count: Number(total?.total ?? 0), liked: false });
  }));

  app.post("/api/admin/login", asyncRoute(async (req, res) => {
    if (isThrottled(req)) {
      res.setHeader("Retry-After", String(Math.ceil(LOGIN_WINDOW_MS / 1000)));
      sendError(res, 429, "Demasiadas tentativas. Aguarde e tente novamente.");
      return;
    }
    const email = normalizeEmail(req.body?.email);
    const password = readPassword(req.body?.password);
    if (!email || !password || password.length > MAX_BODY_CHARS) {
      recordLoginAttempt(req, false);
      sendError(res, 400, "Introduza um email válido e uma palavra-passe com pelo menos 12 caracteres.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    let admin = (await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1))[0];

    if (!admin) {
      const existing = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
      const configuredEmail = normalizeEmail(process.env.ALTO_ADMIN_EMAIL);
      const configuredPassword = process.env.ALTO_ADMIN_PASSWORD;
      if (existing.length || !configuredEmail || !configuredPassword ||
          !constantTimeTextEqual(email, configuredEmail) || !constantTimeTextEqual(password, configuredPassword)) {
        recordLoginAttempt(req, false);
        sendError(res, 401, "Email ou palavra-passe incorrectos.");
        return;
      }
      try {
        const passwordHash = await hashPassword(password);
        await db.insert(adminUsers).values({ email, passwordHash });
        admin = (await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1))[0];
      } catch (error) {
        console.error(`[Admin API] bootstrap failed (${safeErrorCode(error)})`);
        sendError(res, 409, "A configuração inicial já foi iniciada. Tente iniciar sessão.");
        return;
      }
    } else if (!(await verifyPassword(password, admin.passwordHash))) {
      recordLoginAttempt(req, false);
      sendError(res, 401, "Email ou palavra-passe incorrectos.");
      return;
    }

    if (!admin) {
      recordLoginAttempt(req, false);
      sendError(res, 500, "Não foi possível concluir o início de sessão.");
      return;
    }
    const sessionToken = randomBytes(32).toString("hex");
    const sessionHash = hashToken(sessionToken);
    await db.insert(adminSessions).values({
      tokenHash: sessionHash,
      adminUserId: admin.id,
      expiresAt: new Date(Date.now() + SESSION_MS),
    });
    setSessionCookie(res, sessionToken);
    recordLoginAttempt(req, true);
    res.json({ admin: { email: admin.email }, csrfToken: csrfFor(sessionToken) });
  }));

  app.get("/api/admin/me", requireAdmin, asyncRoute(async (_req, res) => {
    const session = res.locals.adminSession as AdminSession;
    res.setHeader("Cache-Control", "no-store");
    res.json({ admin: session.admin, csrfToken: csrfFor(session.sessionToken) });
  }));

  app.get("/api/admin/content", requireAdmin, asyncRoute(async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await getPublicContent());
  }));

  app.put("/api/admin/content", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const inputBytes = Buffer.byteLength(JSON.stringify(req.body ?? {}), "utf8");
    if (inputBytes > MAX_BODY_CHARS) {
      sendError(res, 413, "O conteúdo excede o limite permitido.");
      return;
    }
    const content = validateContent(req.body);
    if (!content) {
      sendError(res, 400, "Verifique os campos. Alguns valores não são válidos ou são demasiado longos.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.transaction(async (tx) => {
      for (const key of ALLOWED_KEYS) {
        await tx.insert(siteSettings).values({ settingKey: key, value: content[key] })
          .onDuplicateKeyUpdate({ set: { value: content[key], updatedAt: new Date() } });
      }
    });
    res.json({ success: true, content });
  }));

  app.get("/api/admin/comments", requireAdmin, asyncRoute(async (_req, res) => {
    const db = await getDbOrFail(res);
    if (!db) return;
    const comments = await db.select().from(communityComments).where(eq(communityComments.status, "pending"))
      .orderBy(communityComments.createdAt).limit(100);
    res.setHeader("Cache-Control", "no-store");
    res.json({ comments });
  }));

  app.put("/api/admin/comments/:id", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isSafeInteger(id) || id < 1 || !["approved", "rejected"].includes(status)) {
      sendError(res, 400, "Comentário ou decisão inválidos.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.update(communityComments).set({ status }).where(eq(communityComments.id, id));
    res.json({ success: true });
  }));

  app.delete("/api/admin/comments/:id", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      sendError(res, 400, "Comentário inválido.");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.delete(communityComments).where(eq(communityComments.id, id));
    res.json({ success: true });
  }));

  app.post("/api/admin/credentials", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const currentPassword = readPassword(req.body?.currentPassword);
    const newPassword = validateNewPassword(req.body?.newPassword);
    const session = res.locals.adminSession as AdminSession;
    if (!email || !currentPassword || !newPassword) {
      sendError(res, 400, "Introduza email válido, palavra-passe actual e nova palavra-passe (mínimo 12 caracteres).");
      return;
    }
    const db = await getDbOrFail(res);
    if (!db) return;
    const admin = (await db.select().from(adminUsers).where(eq(adminUsers.id, session.admin.id)).limit(1))[0];
    if (!admin || !(await verifyPassword(currentPassword, admin.passwordHash))) {
      sendError(res, 401, "A palavra-passe actual não está correcta.");
      return;
    }
    const passwordHash = await hashPassword(newPassword);
    await db.update(adminUsers).set({ email, passwordHash, updatedAt: new Date() }).where(eq(adminUsers.id, admin.id));
    await db.delete(adminSessions).where(eq(adminSessions.adminUserId, admin.id));
    clearSessionCookie(res);
    res.json({ success: true, message: "Credenciais actualizadas. Inicie sessão novamente." });
  }));

  app.post("/api/admin/logout", requireAdmin, requireCsrf, asyncRoute(async (_req, res) => {
    const session = res.locals.adminSession as AdminSession;
    const db = await getDbOrFail(res);
    if (!db) return;
    await db.delete(adminSessions).where(eq(adminSessions.tokenHash, session.sessionHash));
    clearSessionCookie(res);
    res.json({ success: true });
  }));
}
