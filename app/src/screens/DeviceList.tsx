import { graphqlRequestText } from "../api.ts";
import type { Mode } from "../useRuns.ts";
import { ComparisonView, type ScreenProps } from "../components/ComparisonView.tsx";

const DEVICE_COUNT = 50;

// Only the 5 fields the list shows.
const QUERY = `{
  devices(limit: ${DEVICE_COUNT}) {
    nickname
    status
    signal_dbm
    firmware_version
    last_seen_at
  }
}`;

const modes: Mode[] = [
  {
    id: "rest",
    label: "REST",
    shortLabel: "REST",
    request: `GET /api/devices?limit=${DEVICE_COUNT}`,
    expected: { httpRequests: 1, sqlQueries: 1 },
    run: async (client) => {
      await client.get(`/api/devices?limit=${DEVICE_COUNT}`);
    },
  },
  {
    id: "graphql",
    label: "GraphQL",
    shortLabel: "GraphQL",
    request: graphqlRequestText(QUERY, { dataloader: true }),
    expected: { httpRequests: 1, sqlQueries: 1 },
    run: async (client) => {
      await client.graphql(QUERY, { dataloader: true });
    },
  },
];

export function DeviceList(props: ScreenProps) {
  return (
    <ComparisonView
      title="Device list: over-fetching"
      intro={`A list of ${DEVICE_COUNT} devices that shows 5 fields: nickname, status, signal, firmware and last seen.`}
      hypothesis="Both send 1 request and 1 SQL query. GraphQL's response should be much smaller, because it returns only the 5 fields the list asks for."
      explanation="REST returns all 25 fields of every device. GraphQL returns only the 5 fields the list asks for, so its response is much smaller."
      note="The SQL still selects every column. GraphQL saves network here, not database work."
      modes={modes}
      {...props}
    />
  );
}
