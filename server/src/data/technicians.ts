import type { Query } from "../db.ts";
import type { Technician } from "./types.ts";

const TECHNICIAN_COLUMNS = `
  id, name, email, phone, region, skill_level, shift, hired_on`;

export async function getTechnician(query: Query, id: number): Promise<Technician | null> {
  const rows = await query<Technician>(`SELECT ${TECHNICIAN_COLUMNS} FROM technicians WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

// Batch version for DataLoader. See getModelsByIds in models.ts.
export async function getTechniciansByIds(query: Query, ids: readonly number[]): Promise<Technician[]> {
  return query<Technician>(`SELECT ${TECHNICIAN_COLUMNS} FROM technicians WHERE id = ANY($1::int[])`, [ids]);
}
