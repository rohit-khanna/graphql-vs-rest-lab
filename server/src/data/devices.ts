import type { Query } from "../db.ts";

// SELECT * on purpose: the device list screen shows that GraphQL trims the
// response, but the database still reads every column.

export async function listDevices(query: Query, limit: number) {
  return query("SELECT * FROM devices ORDER BY id LIMIT $1", [limit]);
}

export async function getDevice(query: Query, id: number) {
  const rows = await query("SELECT * FROM devices WHERE id = $1", [id]);
  return rows[0] ?? null;
}
