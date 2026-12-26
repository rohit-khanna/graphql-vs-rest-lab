import type { FastifyInstance } from "fastify";
import { getCustomer } from "../data/customers.ts";
import { parseId } from "../params.ts";

export async function customerRoutes(app: FastifyInstance) {
  app.get<{ Params: { id: string } }>("/api/customers/:id", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id === null) return reply.code(400).send({ error: "Invalid id" });
    const customer = await getCustomer(request.db, id);
    if (!customer) return reply.code(404).send({ error: "Customer not found" });
    return customer;
  });
}
