// Row types, one per table. They match db/schema.sql.
// Dates and timestamps are strings because db.ts keeps them as Postgres text.

export type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  plan: string;
  created_at: string;
};

export type DeviceModel = {
  id: number;
  name: string;
  manufacturer: string;
  category: string;
  wifi_standard: string;
  max_speed_mbps: number;
  ethernet_ports: number;
  bands: string;
  antennas: number;
  weight_grams: number;
  power_watts: number;
  release_date: string;
  end_of_life_date: string | null;
  image_url: string;
  description: string;
};

export type Technician = {
  id: number;
  name: string;
  email: string;
  phone: string;
  region: string;
  skill_level: string;
  shift: string;
  hired_on: string;
};

export type Device = {
  id: number;
  customer_id: number;
  model_id: number;
  serial_number: string;
  mac_address: string;
  nickname: string;
  status: string;
  firmware_version: string;
  ip_address: string;
  signal_dbm: number;
  uptime_seconds: number;
  cpu_percent: number;
  memory_percent: number;
  temperature_c: number;
  connected_clients: number;
  download_mbps: number;
  upload_mbps: number;
  latency_ms: number;
  packet_loss_percent: number;
  channel: number;
  room: string;
  last_seen_at: string;
  last_reboot_at: string;
  installed_at: string;
  warranty_ends_on: string;
};

export type Alert = {
  id: number;
  device_id: number;
  technician_id: number;
  severity: string;
  type: string;
  message: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
};

// Shape returned by the REST dashboard endpoint.
export type DashboardDevice = Device & {
  model: DeviceModel;
  alerts: (Alert & { technician: Technician })[];
};
