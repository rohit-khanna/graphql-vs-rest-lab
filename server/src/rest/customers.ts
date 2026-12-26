import type { FastifyInstance } from "fastify";
import { getCustomer } from "../data/customers.ts";
import { idSchema, sendNotFound, type IdRoute } from "./shared.ts";

export async function customerRoutes(app: FastifyInstance) {
  app.get<IdRoute>("/api/customers/:id", { schema: idSchema }, async (request, reply) => {
    const customer = await getCustomer(request.db, request.params.id);
    return customer ?? sendNotFound(reply, "Customer not found");
  });
}
