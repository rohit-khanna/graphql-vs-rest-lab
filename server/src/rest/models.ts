import type { FastifyInstance } from "fastify";
import { getModel } from "../data/models.ts";
import { idSchema, sendNotFound, type IdRoute } from "./shared.ts";

export async function modelRoutes(app: FastifyInstance) {
  app.get<IdRoute>("/api/models/:id", { schema: idSchema }, async (request, reply) => {
    const model = await getModel(request.db, request.params.id);
    if (!model) return sendNotFound(reply, "Model not found");
    // Models rarely change. This lets the browser reuse the answer for
    // 60 seconds without asking the server (the model lookup screen shows this).
    reply.header("Cache-Control", "max-age=60");
    return model;
  });
}
