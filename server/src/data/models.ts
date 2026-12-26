import type { Query } from "../db.ts";

export async function getModel(query: Query, id: number) {
  const rows = await query("SELECT * FROM device_models WHERE id = $1", [id]);
  return rows[0] ?? null;
}
