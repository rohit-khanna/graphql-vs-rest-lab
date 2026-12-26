import DataLoader from "dataloader";
import type { Query } from "../db.ts";
import type { Alert, Customer, DeviceModel, Technician } from "../data/types.ts";
import { getModelsByIds } from "../data/models.ts";
import { getCustomersByIds } from "../data/customers.ts";
import { getTechniciansByIds } from "../data/technicians.ts";
import { getAlertsByDeviceIds } from "../data/alerts.ts";

// Known pattern: DataLoader (batching + per-request caching).
//
// Batching: resolvers call loader.load(id) one at a time. DataLoader collects
// every load() call made in the same tick of the event loop, then calls the
// batch function once with all the IDs. 250 technician lookups become 1 query.
//
// Caching: within one request, load(3) twice returns the same result and
// sends only one ID to the batch function.
//
// The batch function has one rule: return exactly one result per key,
// in the same order as the keys.

export type Loaders = {
  modelById: DataLoader<number, DeviceModel | null>;
  customerById: DataLoader<number, Customer | null>;
  technicianById: DataLoader<number, Technician | null>;
  alertsByDeviceId: DataLoader<number, Alert[]>;
};

// Called once per GraphQL request (see context.ts). Never share loaders
// between requests: the cache would serve stale data, and in an app with
// access rules one user could see another user's records.
export function createLoaders(query: Query): Loaders {
  return {
    modelById: new DataLoader((ids) => batchModels(query, ids)),
    customerById: new DataLoader((ids) => batchCustomers(query, ids)),
    technicianById: new DataLoader((ids) => batchTechnicians(query, ids)),
    alertsByDeviceId: new DataLoader((ids) => batchAlertsByDevice(query, ids)),
  };
}

// ---------- Worked example: one ID -> one record ----------

export async function batchModels(query: Query, ids: readonly number[]): Promise<(DeviceModel | null)[]> {
  // 1. One SQL query for the whole batch.
  const rows = await getModelsByIds(query, ids);

  // 2. Postgres may return rows in any order, and leaves out IDs it cannot find.
  //    Put the rows in a Map so we can look each one up by ID.
  const modelsById = new Map(rows.map((model) => [model.id, model]));

  // 3. Build the result from the keys, not from the rows. This gives one
  //    result per key, in key order, with null where no row was found.
  return ids.map((id) => modelsById.get(id) ?? null);
}

// Same pattern as batchModels.
export async function batchCustomers(query: Query, ids: readonly number[]): Promise<(Customer | null)[]> {
  const rows = await getCustomersByIds(query, ids);
  const customersById = new Map(rows.map((customer) => [customer.id, customer]));
  return ids.map((id) => customersById.get(id) ?? null);
}

// Same pattern as batchModels.
export async function batchTechnicians(query: Query, ids: readonly number[]): Promise<(Technician | null)[]> {
  const rows = await getTechniciansByIds(query, ids);
  const techniciansById = new Map(rows.map((technician) => [technician.id, technician]));
  return ids.map((id) => techniciansById.get(id) ?? null);
}

// ---------- One ID -> many records ----------

export async function batchAlertsByDevice(query: Query, deviceIds: readonly number[]): Promise<Alert[][]> {
  // 1. One SQL query returns a flat list of alerts for every device in the batch.
  const rows = await getAlertsByDeviceIds(query, deviceIds);

  // 2. Group the alerts by device in one pass. Rows arrive sorted by alert id,
  //    and push() keeps that order inside each device's list.
  const alertsByDevice = new Map<number, Alert[]>();
  for (const alert of rows) {
    const list = alertsByDevice.get(alert.device_id);
    if (list) list.push(alert);
    else alertsByDevice.set(alert.device_id, [alert]);
  }

  // 3. One list per key, in key order. A device without alerts gets [] instead
  //    of null, because the schema says alerts is a list that is never null.
  return deviceIds.map((id) => alertsByDevice.get(id) ?? []);
}
