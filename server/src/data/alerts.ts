import type { Query } from "../db.ts";
import type { Alert } from "./types.ts";

const ALERT_COLUMNS = `
  id, device_id, technician_id, severity, type, message, status, created_at,
  acknowledged_at, resolved_at`;

export async function getAlertsByDevice(query: Query, deviceId: number): Promise<Alert[]> {
  return query<Alert>(`SELECT ${ALERT_COLUMNS} FROM alerts WHERE device_id = $1 ORDER BY id`, [deviceId]);
}
