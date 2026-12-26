-- Database schema for the lab.
-- Running this file deletes all tables and creates them again (empty).

-- Hide "table does not exist, skipping" notices on the first run.
SET client_min_messages = warning;

DROP TABLE IF EXISTS alerts;
DROP TABLE IF EXISTS devices;
DROP TABLE IF EXISTS technicians;
DROP TABLE IF EXISTS device_models;
DROP TABLE IF EXISTS customers;

-- IDs are plain integers set by the seed script.
-- v1 has no mutations, so we do not need auto-increment.

CREATE TABLE customers (
  id          integer PRIMARY KEY,
  name        text NOT NULL,
  email       text NOT NULL,
  phone       text NOT NULL,
  address     text NOT NULL,
  city        text NOT NULL,
  state       text NOT NULL,
  postal_code text NOT NULL,
  plan        text NOT NULL,
  created_at  timestamptz NOT NULL
);

CREATE TABLE device_models (
  id               integer PRIMARY KEY,
  name             text NOT NULL,
  manufacturer     text NOT NULL,
  category         text NOT NULL,
  wifi_standard    text NOT NULL,
  max_speed_mbps   integer NOT NULL,
  ethernet_ports   integer NOT NULL,
  bands            text NOT NULL,
  antennas         integer NOT NULL,
  weight_grams     integer NOT NULL,
  power_watts      real NOT NULL,
  release_date     date NOT NULL,
  end_of_life_date date,
  image_url        text NOT NULL,
  description      text NOT NULL
);

CREATE TABLE technicians (
  id          integer PRIMARY KEY,
  name        text NOT NULL,
  email       text NOT NULL,
  phone       text NOT NULL,
  region      text NOT NULL,
  skill_level text NOT NULL,
  shift       text NOT NULL,
  hired_on    date NOT NULL
);

CREATE TABLE devices (
  id                  integer PRIMARY KEY,
  customer_id         integer NOT NULL REFERENCES customers(id),
  model_id            integer NOT NULL REFERENCES device_models(id),
  serial_number       text NOT NULL,
  mac_address         text NOT NULL,
  nickname            text NOT NULL,
  status              text NOT NULL,
  firmware_version    text NOT NULL,
  ip_address          text NOT NULL,
  signal_dbm          integer NOT NULL,
  uptime_seconds      integer NOT NULL,
  cpu_percent         real NOT NULL,
  memory_percent      real NOT NULL,
  temperature_c       real NOT NULL,
  connected_clients   integer NOT NULL,
  download_mbps       real NOT NULL,
  upload_mbps         real NOT NULL,
  latency_ms          real NOT NULL,
  packet_loss_percent real NOT NULL,
  channel             integer NOT NULL,
  room                text NOT NULL,
  last_seen_at        timestamptz NOT NULL,
  last_reboot_at      timestamptz NOT NULL,
  installed_at        timestamptz NOT NULL,
  warranty_ends_on    date NOT NULL
);

CREATE TABLE alerts (
  id              integer PRIMARY KEY,
  device_id       integer NOT NULL REFERENCES devices(id),
  -- NOT NULL keeps query counts predictable: every alert has one technician.
  technician_id   integer NOT NULL REFERENCES technicians(id),
  severity        text NOT NULL,
  type            text NOT NULL,
  message         text NOT NULL,
  status          text NOT NULL,
  created_at      timestamptz NOT NULL,
  acknowledged_at timestamptz,
  resolved_at     timestamptz
);

-- Postgres does not index foreign keys by itself.
-- Without these, every "WHERE device_id = $1" would scan the whole table.
CREATE INDEX devices_customer_id_idx  ON devices (customer_id);
CREATE INDEX devices_model_id_idx     ON devices (model_id);
CREATE INDEX alerts_device_id_idx     ON alerts (device_id);
CREATE INDEX alerts_technician_id_idx ON alerts (technician_id);
