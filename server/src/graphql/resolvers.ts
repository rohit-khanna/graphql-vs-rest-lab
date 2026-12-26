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
  // times and sends 50 separate queries. It cannot know about the other 49.

  Device: {
    customer: (device: Device, _args: unknown, ctx: GraphQLContext) =>
      getCustomer(ctx.db, device.customer_id),

    model: (device: Device, _args: unknown, ctx: GraphQLContext) =>
      getModel(ctx.db, device.model_id),

    alerts: (device: Device, _args: unknown, ctx: GraphQLContext) =>
      getAlertsByDevice(ctx.db, device.id),
  },

  Alert: {
    // Runs once per alert: 50 devices x 5 alerts = 250 queries.
    technician: (alert: Alert, _args: unknown, ctx: GraphQLContext) =>
      getTechnician(ctx.db, alert.technician_id),
  },
};
