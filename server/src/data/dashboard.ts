import type { Query } from "../db.ts";
import { DEVICE_COLUMNS } from "./devices.ts";
import type { DashboardDevice } from "./types.ts";

// One SQL statement for the whole N+1 lab screen: devices, their model,
// their alerts, and each alert's technician.
//
// Postgres builds the nested JSON itself (to_jsonb, jsonb_agg), so we do not
// need to rename every column or regroup flat rows in JavaScript.
const DASHBOARD_SQL = `
  SELECT to_jsonb(d) || jsonb_build_object(
    'model', to_jsonb(m),
    'alerts', (
      SELECT coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object('technician', to_jsonb(t)) ORDER BY a.id), '[]')
      FROM alerts a
      JOIN technicians t ON t.id = a.technician_id
      WHERE a.device_id = d.id
    )
  ) AS device
  FROM (SELECT ${DEVICE_COLUMNS} FROM devices ORDER BY id LIMIT $1) d
  JOIN device_models m ON m.id = d.model_id
  ORDER BY d.id
`;

export async function getDeviceDashboard(query: Query, limit: number): Promise<DashboardDevice[]> {
  const rows = await query<{ device: DashboardDevice }>(DASHBOARD_SQL, [limit]);
  return rows.map((row) => row.device);
}
