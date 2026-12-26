import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { createSchema, createYoga } from "graphql-yoga";
import { resolvers } from "./resolvers.ts";
import { createContext, type GraphQLContext } from "./context.ts";

// What we pass to Yoga for each request (see the route handler below).
type ServerContext = { req: FastifyRequest; reply: FastifyReply };

const typeDefs = readFileSync(join(import.meta.dirname, "schema.graphql"), "utf8");

// The query from the N+1 lab screen. GraphiQL opens with it ready to run.
const N_PLUS_ONE_QUERY = `# Expect 351 SQL queries with x-dataloader: off, and 4 with x-dataloader: on.
# Change x-run-id in the Headers tab for each run, then open
# http://127.0.0.1:4000/api/runs/<your run id> to see the SQL.
query NPlusOneLab {
  devices(limit: 50) {
    id
    nickname
    model { id name }
    alerts {
      id
      severity
      technician { id name }
    }
  }
}
`;

export async function graphqlRoutes(app: FastifyInstance) {
  // ServerContext goes into createContext; GraphQLContext is what resolvers receive.
  const yoga = createYoga<ServerContext, GraphQLContext>({
    schema: createSchema<ServerContext & GraphQLContext>({ typeDefs, resolvers }),
    context: createContext,
    graphiql: {
      defaultQuery: N_PLUS_ONE_QUERY,
      headers: JSON.stringify({ "x-run-id": "graphiql-1", "x-dataloader": "off" }, null, 2),
    },
  });

  // Fastify still runs its hooks first (run counting, latency, request.db),
  // then hands the request to Yoga.
  app.route({
    url: yoga.graphqlEndpoint,
    method: ["GET", "POST", "OPTIONS"],
    handler: (req, reply) => yoga.handleNodeRequestAndResponse(req, reply, { req, reply }),
  });
}
