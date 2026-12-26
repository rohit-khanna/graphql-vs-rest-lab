import type { GraphQLContext } from "./context.ts";
import { listDevices, getDevice } from "../data/devices.ts";
import { getCustomer } from "../data/customers.ts";
import { getModel } from "../data/models.ts";
import { getTechnician } from "../data/technicians.ts";
import { getAlertsByDevice } from "../data/alerts.ts";
import type { Alert, Device } from "../data/types.ts";
import { parseId, parseLimit } from "../params.ts";

// Resolvers call the same data functions as the REST routes.
//
// Fields that match a column (nickname, status, ...) need no resolver:
// GraphQL reads them from the row object by name.

export const resolvers = {
  Query: {
    devices: (_parent: unknown, args: { limit?: number }, ctx: GraphQLContext) =>
      listDevices(ctx.db, parseLimit(args.limit)),

    device: (_parent: unknown, args: { id: string }, ctx: GraphQLContext) => {
      const id = parseId(args.id);
      return id === null ? null : getDevice(ctx.db, id);
    },

    model: (_parent: unknown, args: { id: string }, ctx: GraphQLContext) => {
      const id = parseId(args.id);
      return id === null ? null : getModel(ctx.db, id);
    },
  },

  // The N+1 problem lives in the nested resolvers below.
  // GraphQL calls a nested resolver once for every parent object, and each
  // call only sees its own parent. So for 50 devices, Device.model runs 50
  // times. It cannot know about the other 49.
  //
  // Each resolver has two paths, chosen by the x-dataloader header:
  //   off: call the data function directly, one SQL query per parent.
  //   on:  call loader.load(id). DataLoader collects the IDs from all parents
  //        and sends one SQL query for the whole batch.

  Device: {
    customer: (device: Device, _args: unknown, ctx: GraphQLContext) =>
      ctx.useLoaders
        ? ctx.loaders.customerById.load(device.customer_id)
        : getCustomer(ctx.db, device.customer_id),

    model: (device: Device, _args: unknown, ctx: GraphQLContext) =>
      ctx.useLoaders
        ? ctx.loaders.modelById.load(device.model_id)
        : getModel(ctx.db, device.model_id),

    alerts: (device: Device, _args: unknown, ctx: GraphQLContext) =>
      ctx.useLoaders
        ? ctx.loaders.alertsByDeviceId.load(device.id)
        : getAlertsByDevice(ctx.db, device.id),
  },

  Alert: {
    // Off: runs once per alert, so 50 devices x 5 alerts = 250 queries.
    // On: one query for at most 12 unique technician IDs.
    technician: (alert: Alert, _args: unknown, ctx: GraphQLContext) =>
      ctx.useLoaders
        ? ctx.loaders.technicianById.load(alert.technician_id)
        : getTechnician(ctx.db, alert.technician_id),
  },
};
