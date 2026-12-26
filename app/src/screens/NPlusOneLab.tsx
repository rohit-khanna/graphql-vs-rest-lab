import { graphqlRequestText } from "../api.ts";
import type { Mode } from "../useRuns.ts";
import { ComparisonView, type ScreenProps } from "../components/ComparisonView.tsx";

const DEVICE_COUNT = 50;

const QUERY = `{
  devices(limit: ${DEVICE_COUNT}) {
    id
    nickname
    model { id name }
    alerts {
      id
      severity
      technician { id name }
    }
  }
}`;

const modes: Mode[] = [
  {
    id: "graphql-off",
    label: "GraphQL, DataLoader off",
    shortLabel: "DataLoader off",
    request: graphqlRequestText(QUERY, { dataloader: false }),
    expected: { httpRequests: 1, sqlQueries: 351 },
    run: async (client) => {
      await client.graphql(QUERY, { dataloader: false });
    },
  },
  {
    id: "graphql-on",
    label: "GraphQL, DataLoader on",
    shortLabel: "DataLoader on",
    request: graphqlRequestText(QUERY, { dataloader: true }),
    expected: { httpRequests: 1, sqlQueries: 4 },
    run: async (client) => {
      await client.graphql(QUERY, { dataloader: true });
    },
  },
  {
    id: "rest-dashboard",
    label: "REST dashboard endpoint",
    shortLabel: "REST",
    request: `GET /api/device-dashboard?limit=${DEVICE_COUNT}`,
    expected: { httpRequests: 1, sqlQueries: 1 },
    run: async (client) => {
      await client.get(`/api/device-dashboard?limit=${DEVICE_COUNT}`);
    },
  },
];

export function NPlusOneLab(props: ScreenProps) {
  return (
    <ComparisonView
      title="N+1 lab"
      intro={`Loads ${DEVICE_COUNT} devices, each with its model, 5 alerts, and each alert's technician. Every mode sends one HTTP request. The difference is what happens on the server.`}
      hypothesis="With DataLoader off, each nested field sends its own query: 1 + 50 + 50 + 250 = 351. DataLoader should batch them into 4. The REST endpoint should need only 1."
      explanation={
        <>
          With DataLoader off, each nested resolver queries on its own:
          1 for the devices, 50 for models, 50 for alerts and 250 for technicians. With DataLoader on, each
          level becomes one batch query, so the 250 technician lookups become one query for at most 12 IDs.
        </>
      }
      note="The REST endpoint wins on query count, but it serves only this one screen. GraphQL's advantage is that clients can ask for different shapes without a new endpoint."
      modes={modes}
      {...props}
    />
  );
}
