// In-memory store of runs.
// A "run" is one click of a Run button in the web app. The browser sends the
// same x-run-id header on every request of that run, and we group by it.

export type SqlEntry = {
  sql: string;
  durationMs: number;
};

export type Run = {
  id: string;
  httpRequests: number;
  sql: SqlEntry[];
};

const MAX_RUNS = 50;

// A Map remembers insertion order, so the first key is always the oldest run.
const runs = new Map<string, Run>();

function getOrCreateRun(id: string): Run {
  let run = runs.get(id);
  if (!run) {
    run = { id, httpRequests: 0, sql: [] };
    runs.set(id, run);
    if (runs.size > MAX_RUNS) {
      const oldestId = runs.keys().next().value as string;
      runs.delete(oldestId);
    }
  }
  return run;
}

// Requests without a run ID (for example from GraphiQL or curl) are not recorded.

export function recordHttpRequest(runId: string | null): void {
  if (runId) getOrCreateRun(runId).httpRequests++;
}

export function recordSql(runId: string | null, sql: string, durationMs: number): void {
  if (runId) getOrCreateRun(runId).sql.push({ sql, durationMs });
}

export function getRun(id: string): Run | undefined {
  return runs.get(id);
}
