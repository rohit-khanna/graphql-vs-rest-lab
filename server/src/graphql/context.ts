import type { FastifyRequest } from "fastify";
import { GraphQLError } from "graphql";
import type { Query } from "../db.ts";

// The context is built once per GraphQL request and passed to every resolver.
export type GraphQLContext = {
  // The same per-request query function REST uses, so SQL is logged to the run.
  db: Query;
  // From the "x-dataloader: on | off" header. Default is on.
  useLoaders: boolean;
};

export function createContext({ req }: { req: FastifyRequest }): GraphQLContext {
  const useLoaders = req.headers["x-dataloader"] !== "off";

  // Milestone 3: loaders do not exist yet, so only "off" works.
  // Milestone 4 removes this check and creates the loaders here.
  if (useLoaders) {
    throw new GraphQLError("DataLoader is not ready yet. Send the header x-dataloader: off");
  }

  return { db: req.db, useLoaders };
}
