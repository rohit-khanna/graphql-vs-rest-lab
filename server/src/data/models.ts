import type { Query } from "../db.ts";
import type { DeviceModel } from "./types.ts";

const MODEL_COLUMNS = `
  id, name, manufacturer, category, wifi_standard, max_speed_mbps,
  ethernet_ports, bands, antennas, weight_grams, power_watts, release_date,
  end_of_life_date, image_url, description`;

export async function getModel(query: Query, id: number): Promise<DeviceModel | null> {
  const rows = await query<DeviceModel>(`SELECT ${MODEL_COLUMNS} FROM device_models WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

// Batch version for DataLoader: one query for many IDs.
// "= ANY($1)" takes the whole array as one parameter, so it stays safe from SQL injection.
// Rows come back in no fixed order, and missing IDs are simply absent.
export async function getModelsByIds(query: Query, ids: readonly number[]): Promise<DeviceModel[]> {
  return query<DeviceModel>(`SELECT ${MODEL_COLUMNS} FROM device_models WHERE id = ANY($1::int[])`, [ids]);
}
