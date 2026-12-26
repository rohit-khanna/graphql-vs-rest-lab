// Talks to the lab server and measures one run.
//
// A run is one click of a Run button. Every request in the run carries the
// same x-run-id header, so the server can count its HTTP requests and SQL
// queries. The browser measures bytes and time itself.
//
// Plain fetch on purpose: a GraphQL client cache would hide requests and
// distort the numbers.

export type Settings = {
  networkLatencyMs: number;
  dbLatencyMs: number;
};

export type SqlEntry = {
  sql: string;
  durationMs: number;
};

export type RunResult = {
  httpRequests: number;
  sql: SqlEntry[];
  // Size of the response bodies after decoding (what the app had to parse).
  responseBytes: number;
  // Bytes that came over the network. 0 when the browser cache answered.
  transferBytes: number;
  // From the click until all data was ready.
  totalMs: number;
};

export type Client = {
  // Unique per run. The model lookup screen uses it to start each run with an empty cache.
  runId: string;
  // options.cache is the fetch cache mode, for example "no-store" to skip the browser cache.
  get<T>(path: string, options?: { cache?: RequestCache }): Promise<T>;
  graphql<T>(query: string, options: { dataloader: boolean }): Promise<T>;
};

type ServerRun = {
  httpRequests: number;
  sql: SqlEntry[];
};

function createClient(runId: string, settings: Settings): Client {
  const runHeaders = {
    "x-run-id": runId,
    "x-network-latency-ms": String(settings.networkLatencyMs),
    "x-db-latency-ms": String(settings.dbLatencyMs),
  };

  return {
    runId,

    async get<T>(path: string, options: { cache?: RequestCache } = {}) {
      const response = await fetch(path, { headers: runHeaders, cache: options.cache });
      if (!response.ok) throw new Error(`GET ${path} returned ${response.status}`);
      return (await response.json()) as T;
    },

    async graphql<T>(query: string, { dataloader }: { dataloader: boolean }) {
      const response = await fetch("/graphql", {
        method: "POST",
        headers: {
          ...runHeaders,
          "content-type": "application/json",
          "x-dataloader": dataloader ? "on" : "off",
        },
        body: JSON.stringify({ query }),
      });
      const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
      if (body.errors?.length) throw new Error(body.errors[0].message);
      if (!body.data) throw new Error(`GraphQL request returned ${response.status}`);
      return body.data;
    },
  };
}

// The request text shown in the details panel for a GraphQL mode.
// The run headers (x-run-id, latency) are left out because every mode sends them.
export function graphqlRequestText(query: string, { dataloader }: { dataloader: boolean }): string {
  return `POST /graphql\nx-dataloader: ${dataloader ? "on" : "off"}\n\n${query}`;
}

// Adds up Resource Timing entries for API calls made since `since`.
// The run lookup itself (/api/runs/...) is not part of the run.
function measureBytes(since: number) {
  let responseBytes = 0;
  let transferBytes = 0;
  for (const entry of performance.getEntriesByType("resource") as PerformanceResourceTiming[]) {
    if (entry.startTime < since) continue;
    const path = new URL(entry.name).pathname;
    const isApiCall = path === "/graphql" || (path.startsWith("/api/") && !path.startsWith("/api/runs/"));
    if (!isApiCall) continue;
    responseBytes += entry.decodedBodySize;
    transferBytes += entry.transferSize;
  }
  return { responseBytes, transferBytes };
}

async function fetchServerRun(runId: string): Promise<ServerRun> {
  const response = await fetch(`/api/runs/${runId}`);
  // 404 means no request reached the server, for example when the browser
  // cache answered every request.
  if (response.status === 404) return { httpRequests: 0, sql: [] };
  if (!response.ok) throw new Error(`Could not read run results (${response.status})`);
  return (await response.json()) as ServerRun;
}

export async function measureRun(settings: Settings, work: (client: Client) => Promise<void>): Promise<RunResult> {
  const runId = crypto.randomUUID();
  // Old entries are not needed, and the browser buffer is limited in size.
  performance.clearResourceTimings();

  const start = performance.now();
  await work(createClient(runId, settings));
  const totalMs = performance.now() - start;

  const bytes = measureBytes(start);
  const serverRun = await fetchServerRun(runId);
  return { ...serverRun, ...bytes, totalMs };
}
