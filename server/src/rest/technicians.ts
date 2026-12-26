import type { FastifyInstance } from "fastify";
import { getTechnician } from "../data/technicians.ts";
import { idSchema, sendNotFound, type IdRoute } from "./shared.ts";

export async function technicianRoutes(app: FastifyInstance) {
  app.get<IdRoute>("/api/technicians/:id", { schema: idSchema }, async (request, reply) => {
    const technician = await getTechnician(request.db, request.params.id);
    return technician ?? sendNotFound(reply, "Technician not found");
  });
}
