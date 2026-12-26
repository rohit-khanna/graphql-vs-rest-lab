import type { Query } from "../db.ts";

export async function getTechnician(query: Query, id: number) {
  const rows = await query("SELECT * FROM technicians WHERE id = $1", [id]);
  return rows[0] ?? null;
}
