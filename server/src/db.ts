import pg from "pg";
import { sleep } from "./latency.ts";
import { recordSql } from "./metrics.ts";

// pg turns "date" columns into JavaScript Date objects at local midnight,
// which can shift the day when sent as JSON. Keep them as "YYYY-MM-DD" text.
const DATE_TYPE_ID = 1082;
pg.types.setTypeParser(DATE_TYPE_ID, (value) => value);

// Keep "timestamptz" columns as text too. GraphQL's String type would turn a
// Date object into a number, so both APIs get the same text from Postgres.
const TIMESTAMPTZ_TYPE_ID = 1184;
pg.types.setTypeParser(TIMESTAMPTZ_TYPE_ID, (value) => value);

// Fixed pool size, so timings are comparable between runs.
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://lab:lab@localhost:5432/lab",
  max: 10,
});

// Every data function receives one of these instead of using the pool directly.
// That way every SQL statement is logged against the run that caused it.
// Always pass user input in params ($1, $2, ...), never inside the SQL text.
export type Query = <T extends pg.QueryResultRow>(sql: string, params?: unknown[]) => Promise<T[]>;

export function createQuery(runId: string | null, dbLatencyMs: number): Query {
  return async <T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) => {
    const client = await pool.connect();
    try {
      const start = performance.now();
      // Wait while holding the connection, like a slow database would.
      // If we waited before connect(), parallel queries would all wait
      // at the same time and N+1 would look almost free.
      await sleep(dbLatencyMs);
      const result = await client.query<T>(sql, params);
      recordSql(runId, sql, performance.now() - start);
      return result.rows;
    } finally {
      client.release();
    }
  };
}

export function closePool(): Promise<void> {
  return pool.end();
}
