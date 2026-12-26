import { describe, expect, it } from "vitest";
import type { Query } from "../src/db.ts";
import type { Alert, Technician } from "../src/data/types.ts";
import { batchAlertsByDevice, batchTechnicians, createLoaders } from "../src/graphql/loaders.ts";

// These tests use a fake query function instead of Postgres, so they run fast
// and need no database. The fake behaves like the real batch queries:
// it filters rows by the ID array in params[0]. By default it returns them in
// reverse order, because Postgres does not promise any order without ORDER BY.

function fakeQuery<Row>(rows: Row[], idOf: (row: Row) => number, { reverse = true } = {}) {
  const calls: unknown[][] = [];
  const query = async (_sql: string, params: unknown[] = []) => {
    calls.push(params);
    const ids = params[0] as readonly number[];
    const found = rows.filter((row) => ids.includes(idOf(row)));
    return reverse ? found.reverse() : found;
  };
  // The real Query type is generic over the row type. The fake always returns
  // Row, so we tell TypeScript to trust it.
  return { query: query as unknown as Query, calls };
}

function technician(id: number): Technician {
  return {
    id,
    name: `Technician ${id}`,
    email: `tech${id}@support.example.com`,
    phone: "555-000-0000",
    region: "north",
    skill_level: "mid",
    shift: "day",
    hired_on: "2024-01-01",
  };
}

function alert(id: number, deviceId: number): Alert {
  return {
    id,
    device_id: deviceId,
    technician_id: 1,
    severity: "low",
    type: "weak_signal",
    message: "Signal strength dropped below -75 dBm",
    status: "open",
    created_at: "2026-05-01 10:00:00+00",
    acknowledged_at: null,
    resolved_at: null,
  };
}

describe("technicianById", () => {
  const technicians = [technician(1), technician(2), technician(3)];

  it("returns results in the same order as the keys", async () => {
    const { query } = fakeQuery(technicians, (t) => t.id);
    const result = await batchTechnicians(query, [3, 1, 2]);
    expect(result.map((t) => t?.id)).toEqual([3, 1, 2]);
  });

  it("sends one SQL query per batch", async () => {
    const { query, calls } = fakeQuery(technicians, (t) => t.id);
    const loaders = createLoaders(query);
    await Promise.all([
      loaders.technicianById.load(1),
      loaders.technicianById.load(2),
      loaders.technicianById.load(3),
    ]);
    expect(calls).toHaveLength(1);
  });

  it("returns null for a missing technician", async () => {
    const { query } = fakeQuery(technicians, (t) => t.id);
    const result = await batchTechnicians(query, [1, 99]);
    expect(result).toEqual([technician(1), null]);
  });
});

describe("alertsByDeviceId", () => {
  // Device 10 has two alerts, device 20 has one, device 30 has none.
  // Rows are sorted by alert id, like the real query (ORDER BY id).
  const alerts = [alert(1, 10), alert(2, 20), alert(3, 10)];

  it("returns results in the same order as the keys", async () => {
    const { query } = fakeQuery(alerts, (a) => a.device_id, { reverse: false });
    const result = await batchAlertsByDevice(query, [20, 10]);
    expect(result.map((list) => list.map((a) => a.id))).toEqual([[2], [1, 3]]);
  });

  it("sends one SQL query per batch", async () => {
    const { query, calls } = fakeQuery(alerts, (a) => a.device_id, { reverse: false });
    const loaders = createLoaders(query);
    await Promise.all([
      loaders.alertsByDeviceId.load(10),
      loaders.alertsByDeviceId.load(20),
      loaders.alertsByDeviceId.load(30),
    ]);
    expect(calls).toHaveLength(1);
  });

  it("returns [] for a device without alerts", async () => {
    const { query } = fakeQuery(alerts, (a) => a.device_id, { reverse: false });
    const result = await batchAlertsByDevice(query, [30, 10]);
    expect(result[0]).toEqual([]);
    expect(result[1]).toHaveLength(2);
  });
});
