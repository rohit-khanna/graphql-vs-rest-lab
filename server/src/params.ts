// Input helpers shared by REST and GraphQL, so both follow the same rules.

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

export function parseLimit(value: unknown): number {
  const limit = Number(value ?? DEFAULT_LIMIT);
  if (!Number.isInteger(limit) || limit < 1) return DEFAULT_LIMIT;
  return Math.min(limit, MAX_LIMIT);
}

// Returns null when the ID is not a positive whole number.
export function parseId(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
