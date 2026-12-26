# How it works

These diagrams show how a run moves through the app. For setup and use, see the [README](../README.md).

## How SQL is captured

Every SQL statement goes through one query function, created per request in `server/src/db.ts`. It records the SQL text and time against the run ID from the `x-run-id` header. Parameter values are not recorded. Data functions must use this function, not the pool, or their queries will not show up.

```mermaid
sequenceDiagram
    participant B as Browser (api.ts)
    participant H as onRequest hook (index.ts)
    participant R as Route / resolver
    participant Q as query function (db.ts)
    participant PG as Postgres
    participant M as Run store (metrics.ts)

    B->>B: runId = crypto.randomUUID()
    B->>H: HTTP request + x-run-id, latency headers
    H->>M: recordHttpRequest(runId)
    H->>H: sleep(network latency)
    H->>R: request.db = createQuery(runId, dbLatencyMs)
    R->>Q: query(sql, params)
    Q->>Q: sleep(db latency)
    Q->>PG: client.query(sql, params)
    PG-->>Q: rows
    Q->>M: recordSql(runId, sql, durationMs)
    Q-->>R: rows
    R-->>B: response
    B->>M: GET /api/runs/:id
    M-->>B: { httpRequests, sql[] }
    B->>B: SqlLog.tsx shows the list
```

## How DataLoader is used

The loaders are in `server/src/graphql/loaders.ts`. The comments explain each step. A new set of loaders is created for every request.

The N+1 lab loads 50 devices, each with its model, 5 alerts, and each alert's technician. Without DataLoader, every nested field sends its own SQL query. With DataLoader, the `load()` calls made in the same tick are collected into one query per field.

```mermaid
flowchart LR
    subgraph off ["x-dataloader: off (351 queries)"]
        direction TB
        A1["devices: 1 query"] --> B1["model: 50 queries"]
        A1 --> C1["alerts: 50 queries"]
        C1 --> D1["technician: 250 queries"]
    end
    subgraph on ["x-dataloader: on (4 queries)"]
        direction TB
        A2["devices: 1 query"] --> B2["modelById: 1 query, 50 IDs"]
        A2 --> C2["alertsByDeviceId: 1 query, 50 IDs"]
        C2 --> D2["technicianById: 1 query, at most 12 unique IDs"]
    end
```

Run the loader tests (no database needed):

```sh
cd server
npm test
```

## Device detail: round trips

REST needs 3 steps, because each step needs IDs from the one before. Every request pays the network latency, so the gap grows as latency goes up. GraphQL sends 1 request and the server does the 5 SQL queries.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server

    Note over B,S: REST: up to 9 requests in 3 steps
    B->>S: GET /api/devices/1
    S-->>B: device (customer_id, model_id)
    par Step 2
        B->>S: GET /api/customers/:id
    and
        B->>S: GET /api/models/:id
    and
        B->>S: GET /api/devices/1/alerts
    end
    S-->>B: customer, model, alerts (technician_id)
    par Step 3: one per unique technician
        B->>S: GET /api/technicians/:id
    end
    S-->>B: technicians

    Note over B,S: GraphQL + DataLoader: 1 request, 5 SQL queries
    B->>S: POST /graphql { device { customer model alerts { technician } } }
    S-->>B: everything in one response
```

## Model lookup: caching

The model lookup screen fetches the same device model 5 times, one after another. The REST endpoint sends `Cache-Control: max-age=60` (`server/src/rest/models.ts`), so the browser cache answers after the first request. Browsers do not cache POST requests, so every GraphQL request reaches the server.

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Browser cache
    participant S as Server

    Note over B,S: REST: 1 request reaches the server, 1 SQL query
    B->>C: GET /api/models/1 (lookup 1)
    C->>S: not cached yet
    S-->>C: model + Cache-Control: max-age=60
    C-->>B: model
    loop Lookups 2 to 5
        B->>C: GET /api/models/1
        C-->>B: model from cache
    end

    Note over B,S: GraphQL (POST): 5 requests, 5 SQL queries
    loop Lookups 1 to 5
        B->>S: POST /graphql { model(id: 1) }
        S-->>B: model
    end
```

If REST shows 5 requests, check that "Disable cache" is off in your browser's developer tools.

## Where latency is added

Localhost is so fast that every API style looks free. The two sliders in the web app send headers that make the server wait. Network latency is added once per HTTP request. Database latency is added once per SQL query, while the connection is held, so the cost of extra requests and queries shows up in the time.

```mermaid
flowchart TD
    A["HTTP request with x-network-latency-ms and x-db-latency-ms"] --> B{"Route is /api/runs/:id?"}
    B -- yes --> R["No latency, not counted"]
    B -- no --> C["onRequest hook (index.ts): sleep network latency, 0-200 ms"]
    C --> D["Route or resolver runs"]
    D --> E["query function (db.ts): get a connection from the pool"]
    E --> F["sleep DB latency, 0-50 ms, while holding the connection"]
    F --> G["run the SQL"]
    G --> H{"More SQL for this request?"}
    H -- yes --> E
    H -- no --> I["Send response"]
```

Missing or bad header values become 0, and large values are capped (`server/src/latency.ts`). The pool has 10 connections, so with many parallel queries some must wait for a free connection. This is why N+1 still costs time even when queries run in parallel.
