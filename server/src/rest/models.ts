import type { FastifyInstance } from "fastify";
import { getModel } from "../data/models.ts";
import { parseId } from "../params.ts";

export async function modelRoutes(app: FastifyInstance) {
  app.get<{ Params: { id: string } }>("/api/models/:id", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === null) return reply.code(400).send({ error: "Invalid id" });
    const model = await getModel(request.db, id);
    if (!model) return reply.code(404).send({ error: "Model not found" });
    // Models rarely change. This lets the browser reuse the answer for
    // 60 seconds without asking the server (the model lookup screen shows this).
    reply.header("Cache-Control", "max-age=60");
    return model;
  });
}
