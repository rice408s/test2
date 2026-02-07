import "server-only";
import type { QueryResult, QueryResultRow } from "pg";
import { Pool } from "pg";

declare global {
  // Keep a single pool in dev to avoid exhausting connections on hot reload.
  var __pgPool: Pool | undefined;
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }

  if (!global.__pgPool) {
    global.__pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }

  return global.__pgPool;
}

export async function checkDatabaseConnection() {
  try {
    const result = await dbQuery<{ current_time: string }>(
      "select now()::text as current_time"
    );

    return {
      ok: true as const,
      currentTime: result.rows[0]?.current_time ?? "unknown",
      error: null,
    };
  } catch (error) {
    return {
      ok: false as const,
      currentTime: null,
      error: error instanceof Error ? error.message : "Unknown database error",
    };
  }
}

export async function dbQuery<T extends QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
