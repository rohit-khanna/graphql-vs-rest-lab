import type { Query } from "../db.ts";

export async function getAlertsByDevice(query: Query, deviceId: number) {
  return query("SELECT * FROM alerts WHERE device_id = $1 ORDER BY id", [deviceId]);
}
