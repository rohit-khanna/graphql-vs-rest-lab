import Fastify from "fastify";
import { createQuery, closePool, type Query } from "./db.ts";
import { readLatency, sleep } from "./latency.ts";
import { recordHttpRequest } from "./metrics.ts";
import { deviceRoutes } from "./rest/devices.ts";
import { customerRoutes } from "./rest/customers.ts";
import { technicianRoutes } from "./rest/technicians.ts";
import { modelRoutes } from "./rest/models.ts";
import { dashboardRoutes } from "./rest/dashboard.ts";
import { runRoutes, RUNS_ROUTE } from "./rest/runs.ts";
import { graphqlRoutes } from "./graphql/routes.ts";

// Tell TypeScript that every request carries its own query function.
declare module "fastify" {
  interface FastifyRequest {
    db: Query;
  }
}

const MAX_NETWORK_LATENCY_MS = 200;
const MAX_DB_LATENCY_MS = 50;

// Fastify does not compress responses unless a plugin is added.
// We keep it that way so response sizes in the web app are honest.
const app = Fastify({ logger: true });

// Fastify wants decorators declared up front. This placeholder is replaced by
// the onRequest hook below on every request, so it only throws if that hook is skipped.
app.decorateRequest("db", async () => {
  throw new Error("request.db is set by the onRequest hook");
});

// Runs before every route: count the request, add network latency,
// and give the request a query function that logs SQL to this run.
app.addHook("onRequest", async (request) => {
  if (request.routeOptions.url === RUNS_ROUTE) {
    request.db = createQuery(null, 0);
    return;
  }

  const runIdHeader = request.headers["x-run-id"];
  const runId = typeof runIdHeader === "string" ? runIdHeader : null;
  recordHttpRequest(runId);

  // Added once per HTTP request, like a slow network round trip.
  await sleep(readLatency(request.headers["x-network-latency-ms"], MAX_NETWORK_LATENCY_MS));

  const dbLatencyMs = readLatency(request.headers["x-db-latency-ms"], MAX_DB_LATENCY_MS);
  request.db = createQuery(runId, dbLatencyMs);
});

await app.register(deviceRoutes);
await app.register(customerRoutes);
await app.register(technicianRoutes);
await app.register(modelRoutes);
await app.register(dashboardRoutes);
await app.register(runRoutes);
await app.register(graphqlRoutes);

app.addHook("onClose", async () => {
  await closePool();
});

const port = Number(process.env.PORT ?? 4000);
await app.listen({ port, host: "127.0.0.1" });
