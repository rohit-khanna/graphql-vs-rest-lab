import { useState } from "react";
import { measureRun, type Client, type RunResult, type Settings } from "./api.ts";

// One way to load the data on a screen, for example "GraphQL, DataLoader off".
export type Mode = {
  id: string;
  label: string;
  // Used where space is tight, such as the details panel buttons.
  shortLabel: string;
  // What this mode sends, shown to the user before and after a run.
  request: string;
  // Counts from SPEC.md. Leave one out when it depends on the data.
  expected?: { httpRequests?: number; sqlQueries?: number };
  run: (client: Client) => Promise<void>;
};

// Runs modes and keeps the latest result for each one.
export function useRuns(modes: Mode[], settings: Settings) {
  const [results, setResults] = useState<Record<string, RunResult>>({});
  const [runningId, setRunningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(mode: Mode) {
    setRunningId(mode.id);
    setError(null);
    try {
      const result = await measureRun(settings, mode.run);
      setResults((previous) => ({ ...previous, [mode.id]: result }));
    } catch (e) {
      setError(`${mode.label}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRunningId(null);
    }
  }

  // One after another, so runs do not slow each other down.
  async function runAll() {
    for (const mode of modes) await run(mode);
  }

  return { results, runningId, error, run, runAll };
}
