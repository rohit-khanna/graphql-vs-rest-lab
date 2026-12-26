import type { FastifyInstance } from "fastify";
import { listDevices, getDevice } from "../data/devices.ts";
import { getAlertsByDevice } from "../data/alerts.ts";
import { parseId, parseLimit } from "../params.ts";

type IdParams = { Params: { id: string } };

export async function deviceRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { limit?: string } }>("/api/devices", async (request) => {
    return listDevices(request.db, parseLimit(request.query.limit));
  });

  app.get<IdParams>("/api/devices/:id", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === null) return reply.code(400).send({ error: "Invalid id" });
    const device = await getDevice(request.db, id);
    if (!device) return reply.code(404).send({ error: "Device not found" });
    return device;
  });

  app.get<IdParams>("/api/devices/:id/alerts", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === null) return reply.code(400).send({ error: "Invalid id" });
    return getAlertsByDevice(request.db, id);
  });
}
