// Seed script: prints SQL INSERT statements to stdout.
// The npm script pipes this output into psql inside the Postgres container,
// so this file needs no database library.
//
// All names are invented. The random seed and the reference date are fixed,
// so every run prints exactly the same data.

// ---------- Random numbers ----------

// Known pattern: "mulberry32", a tiny seeded random number generator.
// Math.random() cannot be seeded, so we use this to get the same data every run.
function mulberry32(seed: number) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(42);

function int(min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

function decimal(min: number, max: number, digits = 1): number {
  return Number((min + random() * (max - min)).toFixed(digits));
}

function pick<T>(items: T[]): T {
  return items[int(0, items.length - 1)];
}

// ---------- Dates ----------

// A fixed "now". Using the real clock would make every run different.
const NOW = new Date("2026-06-01T12:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(min: number, max: number): Date {
  return new Date(NOW.getTime() - decimal(min, max, 4) * DAY_MS);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

// For "date" columns we only want YYYY-MM-DD.
function dateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// ---------- SQL output ----------

type Value = string | number | Date | null;

function sqlValue(value: Value): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  if (value instanceof Date) return `'${value.toISOString()}'`;
  // Escape single quotes by doubling them, the standard SQL way.
  return `'${value.replace(/'/g, "''")}'`;
}

// Prints one INSERT per 500 rows, so each statement stays a reasonable size.
function printInsert(table: string, rows: Record<string, Value>[]): void {
  const columns = Object.keys(rows[0]);
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500);
    const values = chunk
      .map((row) => "(" + columns.map((c) => sqlValue(row[c])).join(", ") + ")")
      .join(",\n");
    console.log(`INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${values};`);
  }
}

// ---------- Word lists ----------

const firstNames = ["Avery", "Blake", "Casey", "Dana", "Ellis", "Finley", "Gray", "Harper", "Indy", "Jordan", "Kai", "Logan", "Morgan", "Noel", "Oakley", "Parker", "Quinn", "Riley", "Sage", "Taylor"];
const lastNames = ["Abbott", "Barlow", "Carver", "Dalton", "Emerson", "Foster", "Garrison", "Holloway", "Irving", "Jensen", "Keller", "Lawson", "Mercer", "Norwood", "Osborne", "Prescott", "Ramsey", "Sutton", "Thorne", "Whitley"];
const streets = ["Maple", "Cedar", "Willow", "Lakeview", "Hillcrest", "River", "Sunset", "Meadow", "Pine", "Elm"];
const cities: [string, string][] = [["Fairview", "OR"], ["Brookfield", "WI"], ["Riverton", "UT"], ["Lakewood", "CO"], ["Ashford", "CT"], ["Clayton", "NC"], ["Milford", "OH"], ["Springdale", "AR"]];
const plans = ["basic", "plus", "premium"];

const manufacturers = ["Aerolink", "Brightwave", "Corenet", "Skyforge", "Netorra"];
const categories = ["router", "mesh node", "extender", "gateway"];
const wifiStandards = ["Wi-Fi 5", "Wi-Fi 6", "Wi-Fi 6E", "Wi-Fi 7"];

const regions = ["north", "south", "east", "west"];
const skillLevels = ["junior", "mid", "senior"];
const shifts = ["day", "evening", "night"];

const rooms = ["Living Room", "Office", "Kitchen", "Bedroom", "Basement", "Garage", "Hallway", "Attic"];
const deviceStatuses = ["online", "online", "online", "offline", "degraded"]; // mostly online
const channels = [1, 6, 11, 36, 40, 44, 48, 149, 153, 157];

const severities = ["low", "medium", "high", "critical"];
const alertTypes: [string, string][] = [
  ["high_temperature", "Device temperature is above the safe limit"],
  ["weak_signal", "Signal strength dropped below -75 dBm"],
  ["firmware_outdated", "A newer firmware version is available"],
  ["packet_loss", "Packet loss is above 5 percent"],
  ["reboot_loop", "Device rebooted 3 times in the last hour"],
  ["offline", "Device has not checked in for 15 minutes"],
];
const alertStatuses = ["open", "acknowledged", "resolved"];

// ---------- Tables ----------

function personName(): string {
  return `${pick(firstNames)} ${pick(lastNames)}`;
}

function emailFor(name: string, id: number, domain: string): string {
  return `${name.toLowerCase().replace(" ", ".")}${id}@${domain}`;
}

function phone(): string {
  // 555 numbers are reserved for fiction.
  return `555-${String(int(100, 999))}-${String(int(1000, 9999))}`;
}

const customers = [];
for (let id = 1; id <= 200; id++) {
  const name = personName();
  const [city, state] = pick(cities);
  customers.push({
    id,
    name,
    email: emailFor(name, id, "example.com"),
    phone: phone(),
    address: `${int(10, 9999)} ${pick(streets)} St`,
    city,
    state,
    postal_code: String(int(10000, 99999)),
    plan: pick(plans),
    created_at: daysAgo(400, 1500),
  });
}

const deviceModels = [];
for (let id = 1; id <= 15; id++) {
  const manufacturer = manufacturers[(id - 1) % manufacturers.length];
  const category = pick(categories);
  const wifi = pick(wifiStandards);
  const release = daysAgo(300, 2000);
  deviceModels.push({
    id,
    name: `${manufacturer} ${["AX", "BE", "AC"][id % 3]}${1000 + id * 300}`,
    manufacturer,
    category,
    wifi_standard: wifi,
    max_speed_mbps: pick([1200, 1800, 3000, 5400, 9600]),
    ethernet_ports: int(0, 4),
    bands: pick(["2.4 GHz / 5 GHz", "2.4 GHz / 5 GHz / 6 GHz"]),
    antennas: int(2, 8),
    weight_grams: int(250, 1200),
    power_watts: decimal(6, 30),
    release_date: dateOnly(release),
    // About a third of the models have reached end of life.
    end_of_life_date: random() < 0.33 ? dateOnly(addDays(release, int(700, 1500))) : null,
    image_url: `https://example.com/images/models/${id}.png`,
    description: `A ${wifi} ${category} for homes and small offices.`,
  });
}

const technicians = [];
for (let id = 1; id <= 12; id++) {
  const name = personName();
  technicians.push({
    id,
    name,
    email: emailFor(name, id, "support.example.com"),
    phone: phone(),
    region: pick(regions),
    skill_level: pick(skillLevels),
    shift: pick(shifts),
    hired_on: dateOnly(daysAgo(100, 3000)),
  });
}

function macAddress(): string {
  const parts = [];
  for (let i = 0; i < 6; i++) parts.push(int(0, 255).toString(16).padStart(2, "0"));
  return parts.join(":");
}

const devices = [];
for (let id = 1; id <= 1000; id++) {
  const room = pick(rooms);
  const installed = daysAgo(30, 1200);
  const lastReboot = daysAgo(0, 30);
  devices.push({
    id,
    customer_id: int(1, 200),
    model_id: int(1, 15),
    serial_number: `SN-${String(id).padStart(6, "0")}`,
    mac_address: macAddress(),
    nickname: `${room} Wi-Fi`,
    status: pick(deviceStatuses),
    firmware_version: `${int(1, 3)}.${int(0, 9)}.${int(0, 20)}`,
    ip_address: `192.168.${int(0, 5)}.${int(2, 254)}`,
    signal_dbm: int(-90, -30),
    uptime_seconds: Math.round((NOW.getTime() - lastReboot.getTime()) / 1000),
    cpu_percent: decimal(1, 95),
    memory_percent: decimal(10, 90),
    temperature_c: decimal(30, 80),
    connected_clients: int(0, 40),
    download_mbps: decimal(5, 900),
    upload_mbps: decimal(1, 300),
    latency_ms: decimal(2, 120),
    packet_loss_percent: decimal(0, 8, 2),
    channel: pick(channels),
    room,
    last_seen_at: daysAgo(0, 2),
    last_reboot_at: lastReboot,
    installed_at: installed,
    warranty_ends_on: dateOnly(addDays(installed, 730)),
  });
}

// Every device gets exactly 5 alerts, so query counts in the lab are predictable.
const alerts = [];
let alertId = 1;
for (const device of devices) {
  for (let n = 0; n < 5; n++) {
    const [type, message] = pick(alertTypes);
    const status = pick(alertStatuses);
    const created = daysAgo(0, 90);
    // Timestamps must match the status: resolved alerts were also acknowledged.
    const acknowledged = status === "open" ? null : addDays(created, decimal(0.01, 1, 3));
    const resolved = status === "resolved" && acknowledged ? addDays(acknowledged, decimal(0.01, 3, 3)) : null;
    alerts.push({
      id: alertId++,
      device_id: device.id,
      technician_id: int(1, 12),
      severity: pick(severities),
      type,
      message,
      status,
      created_at: created,
      acknowledged_at: acknowledged,
      resolved_at: resolved,
    });
  }
}

// ---------- Print ----------

// One transaction: either all rows go in, or none do.
console.log("BEGIN;");
console.log("TRUNCATE alerts, devices, technicians, device_models, customers;");
printInsert("customers", customers);
printInsert("device_models", deviceModels);
printInsert("technicians", technicians);
printInsert("devices", devices);
printInsert("alerts", alerts);
console.log("COMMIT;");
