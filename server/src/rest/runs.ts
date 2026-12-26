import type { FastifyInstance } from "fastify";
import { getRun } from "../metrics.ts";
import { sendNotFound } from "./shared.ts";

// The web app calls this after a run to read the server-side numbers.
// index.ts skips counting this route, so reading results does not change them.
export const RUNS_ROUTE = "/api/runs/:id";

export async function runRoutes(app: FastifyInstance) {
  app.get<{ Params: { id: string } }>(RUNS_ROUTE, async (request, reply) => {
    const run = getRun(request.params.id);
    return run ?? sendNotFound(reply, "Run not found");
  });
}
