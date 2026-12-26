import type { FastifyRequest } from "fastify";
import type { Query } from "../db.ts";
import { createLoaders, type Loaders } from "./loaders.ts";

// The context is built once per GraphQL request and passed to every resolver.
export type GraphQLContext = {
  // The same per-request query function REST uses, so SQL is logged to the run.
  db: Query;
  // From the "x-dataloader: on | off" header. Default is on.
  useLoaders: boolean;
  // New loaders for every request. See createLoaders for why.
  loaders: Loaders;
};

export function createContext({ req }: { req: FastifyRequest }): GraphQLContext {
  return {
    db: req.db,
    useLoaders: req.headers["x-dataloader"] !== "off",
    loaders: createLoaders(req.db),
  };
}
