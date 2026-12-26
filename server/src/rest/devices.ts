import type { FastifyInstance } from "fastify";
import { listDevices, getDevice } from "../data/devices.ts";
import { getAlertsByDevice } from "../data/alerts.ts";
import { parseLimit } from "../params.ts";
import { idSchema, limitSchema, sendNotFound, type IdRoute, type LimitRoute } from "./shared.ts";

export async function deviceRoutes(app: FastifyInstance) {
  app.get<LimitRoute>("/api/devices", { schema: limitSchema }, async (request) => {
    return listDevices(request.db, parseLimit(request.query.limit));
  });

  app.get<IdRoute>("/api/devices/:id", { schema: idSchema }, async (request, reply) => {
    const device = await getDevice(request.db, request.params.id);
    return device ?? sendNotFound(reply, "Device not found");
  });

  app.get<IdRoute>("/api/devices/:id/alerts", { schema: idSchema }, async (request) => {
    return getAlertsByDevice(request.db, request.params.id);
  });
}
