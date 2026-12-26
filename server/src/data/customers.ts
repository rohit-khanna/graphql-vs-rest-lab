import type { Query } from "../db.ts";

export async function getCustomer(query: Query, id: number) {
  const rows = await query("SELECT * FROM customers WHERE id = $1", [id]);
  return rows[0] ?? null;
}
