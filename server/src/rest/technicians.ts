import type { FastifyInstance } from "fastify";
import { getTechnician } from "../data/technicians.ts";
import { parseId } from "../params.ts";

export async function technicianRoutes(app: FastifyInstance) {
  app.get<{ Params: { id: string } }>("/api/technicians/:id", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === null) return reply.code(400).send({ error: "Invalid id" });
    const technician = await getTechnician(request.db, id);
    if (!technician) return reply.code(404).send({ error: "Technician not found" });
    return technician;
  });
}
