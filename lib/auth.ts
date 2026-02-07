import "server-only";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { dbQuery } from "@/lib/db";

const scryptAsync = promisify(scrypt);

const PASSWORD_KEY_LENGTH = 64;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SESSION_COOKIE_NAME = "app_session";

declare global {
  var __authSchemaReadyPromise: Promise<void> | undefined;
}

type DbUserRow = {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  created_at: Date;
};

type DbSafeUserRow = {
  id: string;
  email: string;
  display_name: string | null;
  created_at: Date;
};

export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
};

function toAuthUser(row: DbSafeUserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at.toISOString(),
  };
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derivedKey = (await scryptAsync(
    password,
    salt,
    PASSWORD_KEY_LENGTH
  )) as Buffer;
  return `scrypt$${salt.toString("hex")}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password: string, passwordHash: string) {
  const [algorithm, saltHex, keyHex] = passwordHash.split("$");
  if (algorithm !== "scrypt" || !saltHex || !keyHex) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const storedKey = Buffer.from(keyHex, "hex");
  const derivedKey = (await scryptAsync(
    password,
    salt,
    PASSWORD_KEY_LENGTH
  )) as Buffer;

  if (storedKey.length !== derivedKey.length) {
    return false;
  }

  return timingSafeEqual(storedKey, derivedKey);
}

export function getSessionExpirationDate() {
  return new Date(Date.now() + SESSION_TTL_MS);
}

export function getSessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export async function ensureAuthSchema() {
  if (!global.__authSchemaReadyPromise) {
    global.__authSchemaReadyPromise = (async () => {
      await dbQuery(`
        create table if not exists app_users (
          id text primary key,
          email text not null unique,
          password_hash text not null,
          display_name text,
          created_at timestamptz not null default now()
        )
      `);

      await dbQuery(`
        create table if not exists app_sessions (
          id text primary key,
          user_id text not null references app_users(id) on delete cascade,
          token_hash text not null unique,
          expires_at timestamptz not null,
          created_at timestamptz not null default now()
        )
      `);

      await dbQuery(
        `create index if not exists app_sessions_user_id_idx on app_sessions (user_id)`
      );
      await dbQuery(
        `create index if not exists app_sessions_expires_at_idx on app_sessions (expires_at)`
      );
    })();
  }

  await global.__authSchemaReadyPromise;
}

export async function registerUser(params: {
  email: string;
  password: string;
  displayName?: string;
}) {
  await ensureAuthSchema();

  const email = normalizeEmail(params.email);
  const password = params.password;
  const displayName = params.displayName?.trim() || null;

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false as const, message: "邮箱格式不正确" };
  }

  if (password.length < 8) {
    return { ok: false as const, message: "密码至少 8 位" };
  }

  const existing = await dbQuery<{ id: string }>(
    `select id from app_users where email = $1 limit 1`,
    [email]
  );

  if (existing.rows.length > 0) {
    return { ok: false as const, message: "该邮箱已注册" };
  }

  const passwordHash = await hashPassword(password);
  const created = await dbQuery<DbSafeUserRow>(
    `insert into app_users (id, email, password_hash, display_name)
     values ($1, $2, $3, $4)
     returning id, email, display_name, created_at`,
    [randomUUID(), email, passwordHash, displayName]
  );

  return { ok: true as const, user: toAuthUser(created.rows[0]) };
}

export async function loginUser(params: { email: string; password: string }) {
  await ensureAuthSchema();

  const email = normalizeEmail(params.email);
  const password = params.password;

  const result = await dbQuery<DbUserRow>(
    `select id, email, password_hash, display_name, created_at
     from app_users
     where email = $1
     limit 1`,
    [email]
  );

  const user = result.rows[0];
  if (!user) {
    return { ok: false as const, message: "邮箱或密码错误" };
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return { ok: false as const, message: "邮箱或密码错误" };
  }

  return {
    ok: true as const,
    user: toAuthUser({
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      created_at: user.created_at,
    }),
  };
}

export async function createSession(userId: string) {
  await ensureAuthSchema();

  const sessionToken = randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(sessionToken);
  const expiresAt = getSessionExpirationDate();

  await dbQuery(
    `insert into app_sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [randomUUID(), userId, tokenHash, expiresAt.toISOString()]
  );

  return { sessionToken, expiresAt };
}

export async function getUserBySessionToken(sessionToken: string) {
  await ensureAuthSchema();

  if (!sessionToken) {
    return null;
  }

  const tokenHash = hashSessionToken(sessionToken);
  const result = await dbQuery<DbSafeUserRow>(
    `select u.id, u.email, u.display_name, u.created_at
     from app_sessions s
     join app_users u on u.id = s.user_id
     where s.token_hash = $1
       and s.expires_at > now()
     limit 1`,
    [tokenHash]
  );

  const user = result.rows[0];
  return user ? toAuthUser(user) : null;
}

export async function deleteSession(sessionToken: string) {
  await ensureAuthSchema();

  if (!sessionToken) {
    return;
  }

  await dbQuery(`delete from app_sessions where token_hash = $1`, [
    hashSessionToken(sessionToken),
  ]);
}
