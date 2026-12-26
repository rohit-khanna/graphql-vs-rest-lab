import type { FastifyInstance } from "fastify";
import { getDeviceDashboard } from "../data/dashboard.ts";
import { parseLimit } from "../params.ts";

// A purpose-built endpoint for one screen. It keeps the comparison fair:
// well-designed REST has no N+1 problem either, but it only fits this screen.
export async function dashboardRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { limit?: string } }>("/api/device-dashboard", async (request) => {
    return getDeviceDashboard(request.db, parseLimit(request.query.limit));
  });
}
