import { graphqlRequestText, type Client } from "../api.ts";
import type { Mode } from "../useRuns.ts";
import { ComparisonView, type ScreenProps } from "../components/ComparisonView.tsx";

const DEVICE_ID = 1;

const QUERY = `{
  device(id: ${DEVICE_ID}) {
    id
    nickname
    status
    customer { id name email }
    model { id name manufacturer }
    alerts {
      id
      severity
      message
      technician { id name }
    }
  }
}`;

// Only the fields the REST flow needs to find the next URLs.
type DeviceRow = { customer_id: number; model_id: number };
type AlertRow = { technician_id: number };

// Skip the browser cache: /api/models/:id may be cached from another screen,
// and this screen is about round trips, not caching.
const noCache = { cache: "no-store" as const };

async function loadWithRest(client: Client) {
  // Step 1: the device, to learn which customer and model to fetch.
  const device = await client.get<DeviceRow>(`/api/devices/${DEVICE_ID}`, noCache);

  // Step 2: three requests in parallel.
  const [, , alerts] = await Promise.all([
    client.get(`/api/customers/${device.customer_id}`, noCache),
    client.get(`/api/models/${device.model_id}`, noCache),
    client.get<AlertRow[]>(`/api/devices/${DEVICE_ID}/alerts`, noCache),
  ]);

  // Step 3: one request per unique technician, in parallel.
  const technicianIds = new Set(alerts.map((alert) => alert.technician_id));
  await Promise.all([...technicianIds].map((id) => client.get(`/api/technicians/${id}`, noCache)));
}

const modes: Mode[] = [
  {
    id: "rest",
    label: "REST",
    shortLabel: "REST",
    request: [
      `1. GET /api/devices/${DEVICE_ID}`,
      ``,
      `2. In parallel:`,
      `   GET /api/customers/:customer_id`,
      `   GET /api/models/:model_id`,
      `   GET /api/devices/${DEVICE_ID}/alerts`,
      ``,
      `3. In parallel, one per unique technician:`,
      `   GET /api/technicians/:id`,
    ].join("\n"),
    // No expected counts: they depend on how many unique technicians the alerts have.
    run: loadWithRest,
  },
  {
    id: "graphql",
    label: "GraphQL + DataLoader",
    shortLabel: "GraphQL",
    request: graphqlRequestText(QUERY, { dataloader: true }),
    expected: { httpRequests: 1, sqlQueries: 5 },
    run: async (client) => {
      await client.graphql(QUERY, { dataloader: true });
    },
  },
];

export function DeviceDetail(props: ScreenProps) {
  return (
    <ComparisonView
      title="Device detail: round trips"
      intro="One device with its customer, model, alerts, and each alert's technician."
      hypothesis="REST needs up to 9 requests in 3 steps. GraphQL should need only 1, so its lead should grow as network latency goes up."
      explanation={
        <>
          REST needs up to 9 requests in 3 steps, and each step waits for the one before it. GraphQL sends 1
          request and the server runs 5 SQL queries. Try the Mobile network preset: every REST step pays the
          network latency again, so the gap grows.
        </>
      }
      modes={modes}
      {...props}
    />
  );
}
