import type { FastifyReply } from "fastify";

// Fastify checks params and query strings against these JSON schemas before the
// handler runs. Bad input gets a 400 response, and strings like "7" become numbers.

export type IdRoute = { Params: { id: number } };
export type LimitRoute = { Querystring: { limit: number } };

export const idSchema = {
  params: {
    type: "object",
    properties: { id: { type: "integer", minimum: 1 } },
    required: ["id"],
  },
};

// No maximum here: values above 100 are capped by parseLimit, the same as in GraphQL.
export const limitSchema = {
  querystring: {
    type: "object",
    properties: { limit: { type: "integer", minimum: 1, default: 50 } },
  },
};

// Same error shape as Fastify's own 400 responses.
export function sendNotFound(reply: FastifyReply, message: string) {
  return reply.code(404).send({ statusCode: 404, error: "Not Found", message });
}
