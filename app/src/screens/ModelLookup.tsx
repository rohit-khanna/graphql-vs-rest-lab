import { graphqlRequestText } from "../api.ts";
import type { Mode } from "../useRuns.ts";
import { ComparisonView, type ScreenProps } from "../components/ComparisonView.tsx";

const MODEL_ID = 1;
const LOOKUPS = 5;

const QUERY = `{
  model(id: ${MODEL_ID}) {
    id
    name
    manufacturer
    wifi_standard
    max_speed_mbps
  }
}`;

const modes: Mode[] = [
  {
    id: "rest",
    label: "REST",
    shortLabel: "REST",
    request: `GET /api/models/${MODEL_ID}   (${LOOKUPS} times, one after another)\n\nResponse header:\nCache-Control: max-age=60`,
    expected: { httpRequests: 1, sqlQueries: 1 },
    run: async (client) => {
      // The run ID in the URL gives every run an empty cache, like a first visit.
      // Inside the run the URL stays the same, so the browser cache can answer.
      const path = `/api/models/${MODEL_ID}?run=${client.runId}`;
      for (let i = 0; i < LOOKUPS; i++) await client.get(path);
    },
  },
  {
    id: "graphql",
    label: "GraphQL (POST)",
    shortLabel: "GraphQL",
    request: `${graphqlRequestText(QUERY, { dataloader: true })}\n\n(${LOOKUPS} times, one after another)`,
    expected: { httpRequests: LOOKUPS, sqlQueries: LOOKUPS },
    run: async (client) => {
      for (let i = 0; i < LOOKUPS; i++) await client.graphql(QUERY, { dataloader: true });
    },
  },
];

export function ModelLookup(props: ScreenProps) {
  return (
    <ComparisonView
      title="Model lookup: caching"
      intro={`Fetches the same device model ${LOOKUPS} times, one after another.`}
      hypothesis="REST should reach the server once, because the browser caches the GET response. GraphQL uses POST, which browsers do not cache, so it should reach the server every time."
      explanation={
        <>
          REST reaches the server once. The browser cache answers the other {LOOKUPS - 1} requests, so
          Transferred stays small. Browsers do not cache POST requests, so GraphQL reaches the server{" "}
          {LOOKUPS} times.
        </>
      }
      note={
        <>
          GraphQL can be cached too (GET requests, persisted queries, client caches), but it takes extra
          setup. If REST shows {LOOKUPS} requests, check that "Disable cache" is off in your browser's
          developer tools.
        </>
      }
      modes={modes}
      {...props}
    />
  );
}
