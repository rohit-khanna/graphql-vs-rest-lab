import type { Query } from "../db.ts";
import type { Device } from "./types.ts";

// Every column on purpose: the device list screen shows that GraphQL trims
// the response, but the database still reads all of these.
export const DEVICE_COLUMNS = `
  id, customer_id, model_id, serial_number, mac_address, nickname, status,
  firmware_version, ip_address, signal_dbm, uptime_seconds, cpu_percent,
  memory_percent, temperature_c, connected_clients, download_mbps, upload_mbps,
  latency_ms, packet_loss_percent, channel, room, last_seen_at, last_reboot_at,
  installed_at, warranty_ends_on`;

export async function listDevices(query: Query, limit: number): Promise<Device[]> {
  return query<Device>(`SELECT ${DEVICE_COLUMNS} FROM devices ORDER BY id LIMIT $1`, [limit]);
}

export async function getDevice(query: Query, id: number): Promise<Device | null> {
  const rows = await query<Device>(`SELECT ${DEVICE_COLUMNS} FROM devices WHERE id = $1`, [id]);
  return rows[0] ?? null;
}
