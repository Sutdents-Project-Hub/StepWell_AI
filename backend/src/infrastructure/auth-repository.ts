import { randomUUID } from "node:crypto";
import { createSessionToken, hashSessionToken, verifyPassword } from "./auth";
import { pool, query } from "./database";

type AccountRow = {
  id: string;
  email: string;
  password_hash: string;
};

export type AuthenticatedAccount = {
  id: string;
  email: string;
};

function accountFrom(row: Pick<AccountRow, "id" | "email">): AuthenticatedAccount {
  return { id: row.id, email: row.email };
}

function httpError(statusCode: number, code: string, message: string) {
  return Object.assign(new Error(message), { statusCode, code });
}

export async function registerAccount(input: { email: string; passwordHash: string }): Promise<AuthenticatedAccount> {
  const client = await pool.connect();
  try {
    const id = randomUUID();
    await client.query("BEGIN");
    const result = await client.query<AccountRow>(
      `INSERT INTO accounts (id, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, email, password_hash`,
      [id, input.email, input.passwordHash],
    );
    await client.query("INSERT INTO profiles (user_id) VALUES ($1)", [id]);
    await client.query("COMMIT");
    return accountFrom(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if (typeof error === "object" && error && "code" in error && error.code === "23505") {
      throw httpError(409, "registration_unavailable", "目前無法建立帳號，請確認資料後再試。");
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function authenticateAccount(email: string, password: string): Promise<AuthenticatedAccount> {
  const result = await query<AccountRow>(
    "SELECT id, email, password_hash FROM accounts WHERE email = $1 LIMIT 1",
    [email],
  );
  const account = result.rows[0];
  if (!account || !(await verifyPassword(account.password_hash, password))) {
    throw httpError(401, "invalid_credentials", "電子信箱或密碼不正確。");
  }
  return accountFrom(account);
}

export async function createSession(userId: string, ttlHours: number) {
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);
  await query(
    `INSERT INTO auth_sessions (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [randomUUID(), userId, hashSessionToken(token), expiresAt],
  );
  return { token, expiresAt: expiresAt.toISOString() };
}

export async function findAccountBySessionToken(token: string): Promise<AuthenticatedAccount | null> {
  const result = await query<Pick<AccountRow, "id" | "email">>(
    `SELECT accounts.id, accounts.email
     FROM auth_sessions
     INNER JOIN accounts ON accounts.id = auth_sessions.user_id
     WHERE auth_sessions.token_hash = $1
       AND auth_sessions.revoked_at IS NULL
       AND auth_sessions.expires_at > NOW()
     LIMIT 1`,
    [hashSessionToken(token)],
  );
  if (!result.rows[0]) return null;
  void query("UPDATE auth_sessions SET last_used_at = NOW() WHERE token_hash = $1", [hashSessionToken(token)]).catch(() => undefined);
  return accountFrom(result.rows[0]);
}

export async function revokeSession(token: string) {
  await query(
    "UPDATE auth_sessions SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL",
    [hashSessionToken(token)],
  );
}

export async function deleteAccount(userId: string) {
  await query("DELETE FROM accounts WHERE id = $1", [userId]);
}
