# GraphQL vs REST Lab

A small lab app. It loads the same device data in three ways and shows what each one costs:

- REST
- GraphQL
- GraphQL + DataLoader

It counts HTTP requests and SQL queries for every run, so you can see the N+1 problem and how DataLoader fixes it.

## Use case

Use this lab when you need to choose between REST and GraphQL for an API, or to explain the difference to a team. Instead of opinions, it gives you numbers: requests, SQL queries, response size and time, all on the same data.

All data is invented.

## Status

| Part | Ready |
|---|---|
| Database and seed data | Yes |
| REST API | Yes |
| GraphQL API | Yes |
| Web app | Not yet |

## Requirements

- Docker
- Node.js 26 (see `.nvmrc`). Node runs the TypeScript files directly, with no build step.

## Set up the database

```sh
docker compose up -d --wait
cd server
npm run db:reset   # create empty tables (deletes existing data)
npm run db:seed    # load the sample data
npm run db:check   # show row counts
```

You should see 200 customers, 15 device models, 12 technicians, 1,000 devices and 5,000 alerts. Every device has exactly 5 alerts.

The seed uses a fixed random seed, so you get the same data every time.

## Start the server

```sh
cd server
npm install
npm run dev        # http://127.0.0.1:4000, restarts when files change
```

## REST API

| Endpoint | Returns |
|---|---|
| `GET /api/devices?limit=50` | Devices (limit is capped at 100) |
| `GET /api/devices/:id` | One device |
| `GET /api/devices/:id/alerts` | Alerts for one device |
| `GET /api/customers/:id` | One customer |
| `GET /api/technicians/:id` | One technician |
| `GET /api/models/:id` | One device model (the browser may cache it for 60 seconds) |
| `GET /api/device-dashboard?limit=50` | Devices with model, alerts and technicians, from one SQL query |
| `GET /api/runs/:id` | Numbers recorded for one run (not counted itself) |

## GraphQL API

Open http://127.0.0.1:4000/graphql in your browser to use GraphiQL. It opens with the N+1 lab query and the headers ready to run.

The schema is in `server/src/graphql/schema.graphql`.

| Header | Meaning |
|---|---|
| `x-dataloader: off` | Nested fields send one SQL query per parent (shows the N+1 problem) |
| `x-dataloader: on` | Default. Nested fields are batched with DataLoader, one SQL query per field |

Try it:

1. Run the query in GraphiQL.
2. Open http://127.0.0.1:4000/api/runs/graphiql-1 to see 351 SQL queries.
3. Change `x-run-id` in the Headers tab before the next run, or the counts add up.
4. Set `x-dataloader` to `on` and run again. You should see 4 SQL queries.

## How DataLoader is used

The loaders are in `server/src/graphql/loaders.ts`. The comments explain each step. A new set of loaders is created for every request.

Run the loader tests (no database needed):

```sh
cd server
npm test
```

## Measuring a run by hand

The web app sets these headers for you. You only need them when you call the API yourself, with `curl -H` or in the GraphiQL Headers tab. All of them are optional.

| Header | Meaning |
|---|---|
| `x-run-id` | Groups requests into one run. Read the results from `GET /api/runs/:id`. |
| `x-network-latency-ms` | Extra wait per HTTP request (0-200) |
| `x-db-latency-ms` | Extra wait per SQL query (0-50) |

Example:

```sh
curl -H 'x-run-id: demo' 'http://127.0.0.1:4000/api/devices?limit=5'
curl http://127.0.0.1:4000/api/runs/demo
```

The server keeps the last 50 runs in memory. Restarting the server clears them.

## Stop

```sh
docker compose down      # stop Postgres, keep the data
docker compose down -v   # stop Postgres and delete the data
```
