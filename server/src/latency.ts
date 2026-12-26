// Simulated latency. Localhost is so fast that every API style looks free,
// so the web app can ask the server to wait a little.

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Reads a latency header such as "x-db-latency-ms: 20".
// Missing or bad values become 0. Large values are capped at max.
export function readLatency(header: string | string[] | undefined, max: number): number {
  const ms = Number(header);
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(ms, max);
}
