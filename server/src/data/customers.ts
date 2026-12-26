import type { Query } from "../db.ts";
import type { Customer } from "./types.ts";

const CUSTOMER_COLUMNS = `
  id, name, email, phone, address, city, state, postal_code, plan, created_at`;

export async function getCustomer(query: Query, id: number): Promise<Customer | null> {
  const rows = await query<Customer>(`SELECT ${CUSTOMER_COLUMNS} FROM customers WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

// Batch version for DataLoader. See getModelsByIds in models.ts.
export async function getCustomersByIds(query: Query, ids: readonly number[]): Promise<Customer[]> {
  return query<Customer>(`SELECT ${CUSTOMER_COLUMNS} FROM customers WHERE id = ANY($1::int[])`, [ids]);
}
