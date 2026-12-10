# Wiremit Transfers

A Node.js 24 and Express service for creating, viewing, listing, and cancelling demo USD transfers. PostgreSQL 17 stores customers, saved recipients, and transfers.

## Project focus

I focused on **DevOps and database implementation** so the service would be easy to start and demonstrate on another machine. Docker Compose starts the app and PostgreSQL together, waits for the database health check, and loads sample data on the first startup with an empty volume.

In PostgreSQL, I used a composite foreign key to ensure that a transfer can only use a recipient saved by the sending customer. I also made cancellation a single database update that succeeds only while a transfer is pending, so two cancellation requests for the same transfer cannot both succeed.

## Architecture

![Wiremit Transfers architecture showing the browser, Wiremit app, PostgreSQL, and Docker volume](docs/architecture.jpg)

## Start the service

Open Docker Desktop and run these commands from the repository root.

```sh
cp -n .env.example .env
docker compose up --build -d
docker compose ps
curl -i http://localhost:3000/health
```

Look for `app` to be running and `db` to be healthy. The health endpoint returns HTTP 200 with `{"status":"ok"}` when the app can reach PostgreSQL. Open the [browser demo](http://localhost:3000/).

The app connects to PostgreSQL at `db:5432` on the Compose network. A database client on your Mac can connect through `127.0.0.1:5433` by default. Local settings come from `.env`.

## Task 1 · Database and SQL reports

[Schema](db/schema.sql) creates the customers, recipients, and transfers tables. [Seed data](db/seed.sql) adds three customers, four recipients, and ten transfers across different dates and statuses. PostgreSQL runs both files when it initializes an empty Docker volume. Later starts reuse the saved records.

Run all three [SQL reports](db/queries.sql) from Terminal.

```sh
docker compose exec -T db psql -U wiremit -d wiremit -v ON_ERROR_STOP=1 < db/queries.sql
```

| Report | What to show |
| --- | --- |
| Pending transfers older than one hour | Sender and recipient names, amount, and creation time, with the oldest transfers first. |
| Current-month totals by customer | Transfer amounts and fees for the Harare calendar month, ordered by total amount from highest to lowest. The report includes all statuses. |
| Customers with no transfers | Customers with no transfer records across all dates and statuses. Kuda Ncube appears in the seed data. |

To inspect the database interactively, run `docker compose exec db psql -U wiremit -d wiremit`. At the database prompt, use `\dt` to list tables, `\d transfers` to inspect the transfer table, and `\q` to exit.

## Task 2 · Fee calculation

The fee is **3%**, rounded to the nearest cent, with a **$2.00 minimum**. The calculation uses cents and the API adds the fee to the transfer amount. The standalone demo prints expected and calculated fees for the five brief examples. The unit tests also cover a half-cent case.

```sh
node task2/fee-demo.js
node --test test/fee.test.js task2/fee-demo.test.js task2/wrong-function.test.js
```

## Task 3 · Transfer API

| Endpoint | Result |
| --- | --- |
| `GET /health` | Returns `200` when PostgreSQL is reachable or `503` when it is unavailable. |
| `POST /transfers` | Accepts `customerId`, `recipientId`, and `amount`. Returns the new pending transfer with `201` or a validation error with `400`. |
| `GET /transfers/:id` | Returns a transfer or `404` if the ID does not exist. |
| `GET /customers/:id/transfers` | Lists transfers newest first and supports a filter such as `?status=PENDING`. |
| `PATCH /transfers/:id/cancel` | Cancels a pending transfer or returns `409` if it already has a final status. |

Amounts must be **$10.00 to $1,000.00 USD**, inclusive, with up to two decimal places.

For a manual API demo, run `bash scripts/api-demo.sh` with Node.js installed. Each run creates and cancels one demo transfer. In VS Code, install [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client), open [api-demo.http](scripts/api-demo.http), and click **Send Request** in order. Run the create request before reading or cancelling so those requests can reuse the returned ID.

## Task 4 · Automated tests and CI

Use Node.js 24 and keep the Compose database running. Install dependencies, then create and load the separate test database once.

```sh
npm ci
docker compose exec -T db createdb -U wiremit wiremit_test
docker compose exec -T db psql -U wiremit -d wiremit_test -v ON_ERROR_STOP=1 < db/schema.sql
npm test
```

With the test database already set up, run `npm test` directly. The API tests cover transfer creation, invalid input, and cancellation, including a second cancellation attempt. [GitHub Actions](.github/workflows/ci.yml) runs the suite on every push with a fresh PostgreSQL test database.

## Task 5 · Presentation walkthrough

1. Start Docker Compose, show the service status, and run the health check.
2. In the browser, select **Amara Moyo** and **Rudo Moyo**. Enter **50.00** and click **Create transfer**. Show **Amount $50.00 · Fee $2.00 · Total $52.00 · PENDING**.
3. Submit **9.99** to show the validation message. In the original transfer's history row, choose **Cancel** and click **Apply**. Show the updated **CANCELLED** status.
4. Run the three SQL reports from Terminal.


When finished, run `docker compose down`. The database volume keeps the saved transfers for the next run.

## What I would do next

Add authentication and authorize customers to access only their own records. I would also add versioned migrations so an existing database can pick up schema changes.

## Docker references

- Running the Wiremit app and database from one Compose file. [Docker Compose Quickstart](https://docs.docker.com/compose/gettingstarted/)
- Connecting Node.js to PostgreSQL and keeping records in a named volume. [Node.js with PostgreSQL in Docker Compose](https://docs.docker.com/guides/nodejs/develop/#add-a-local-database-and-persist-data)
- Running the schema and seed scripts from `/docker-entrypoint-initdb.d/` when the database volume is empty. [Official PostgreSQL Docker image](https://hub.docker.com/_/postgres)
- Waiting for PostgreSQL to pass its `pg_isready` check before starting the app. [Compose startup order and health checks](https://docs.docker.com/compose/how-tos/startup-order/)
- Building the app image before starting and running the services in the background with `--build -d`. [Docker Compose CLI reference](https://docs.docker.com/reference/cli/docker/compose/up/)

## AI assistance

I used AI mainly to help plan the architecture, write automated tests, and diagnose and fix bugs.
I would add authentication and restrict customers to their own records. 
## Next
I would deploy Wiremit on an Azure virtual machine using Docker Compose, then move the app to Azure Kubernetes Service (AKS) to manage deployments and scale the app.

## What I’m proud of

I’m proud of how I set up Docker Compose. With one command, I can start the Node.js app and PostgreSQL, and on a fresh setup the database loads the sample data automatically. I also tested the API with `curl` in Terminal and the REST Client extension in VS Code. That made it easy to show a successful transfer, an invalid request, and a cancellation during the demo.
