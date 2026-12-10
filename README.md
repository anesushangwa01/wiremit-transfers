# Wiremit transfers

This API creates, reads, lists, and cancels USD transfers. I focused on the database and backend, particularly enforcing recipient ownership in PostgreSQL and making cancellation safe when requests arrive together.

## Start with Docker Compose

```sh
cp -n .env.example .env
docker compose up --build
```

In a second terminal, check that the API can reach PostgreSQL.

```sh
curl -i http://localhost:3000/health
```

PostgreSQL 17 loads the schema and 10 sample transfers on the first startup of its named volume. Use `docker compose down` to stop the stack and keep its data. If port 3000 is busy, set `API_PORT=3002` in `.env` and use that port in the examples. The PostgreSQL 17 volume is separate from the PostgreSQL 16 volume used in Task 1.

## Try the API

Open `http://localhost:3000/` for the demo page. Select Amara Moyo and Rudo Moyo, create a $50.00 pending transfer, try $9.99 to see validation, then choose **Cancel** and click **Apply** in the history. For other demo outcomes, choose **Mark paid** or **Mark failed** on a pending transfer. The page loads sender and recipient names from the database through the API.

This example uses a customer and recipient from the seed data. The response includes the transfer ID for the read and cancel requests.

```sh
curl -i -X POST http://localhost:3000/transfers \
  -H 'Content-Type: application/json' \
  -d '{"customerId":1,"recipientId":1,"amount":50}'
transfer_id=11  # Replace 11 with the returned ID.
curl -i "http://localhost:3000/transfers/$transfer_id"
curl -i 'http://localhost:3000/customers/1/transfers?status=PENDING'
curl -i -X PATCH "http://localhost:3000/transfers/$transfer_id/cancel"
```

Try an amount of `9.99` to see a `400` response. A second cancellation returns `409`.

The amount must be a JSON number in USD between 10 and 1000, with at most two decimal places. The fee is 3%, rounded to the nearest cent with a $2.00 minimum. The response uses two-decimal strings for money fields.

## Run the SQL reports

```sh
docker compose exec -T db psql -U wiremit -d wiremit -v ON_ERROR_STOP=1 < db/queries.sql
```

- **Pending transfers older than one hour.** Immediately after a fresh seed, Amara Moyo's two-hour-old transfer to Rudo Moyo appears. Tariro Dube's 15-minute-old transfer is too recent.
- **Monthly totals.** The report includes all statuses in the current calendar month in Africa/Harare. Last month's transfers are excluded. When both pending transfers fall in the current month, Tariro ranks first with USD 725.00 in amounts and USD 21.75 in fees, followed by Amara with USD 350.00 and USD 11.00. Near the start of the month, a pending transfer can still fall in the previous month.
- **Customers with no transfers.** Kuda Ncube appears because no transfer references that customer.

## Run tests locally

Use Node.js 24, matching Docker and CI. With PostgreSQL running, create the separate test database and load its schema once. The API tests create and clean up their own fixtures.

```sh
npm ci
docker compose exec -T db createdb -U wiremit wiremit_test
docker compose exec -T db psql -U wiremit -d wiremit_test -v ON_ERROR_STOP=1 < db/schema.sql
npm test
```

GitHub Actions runs the same tests on each push using a fresh PostgreSQL 17 service. You can also run the API directly on your Mac with `npm start` while the Compose database is running. Stop the Compose API first to free port 3000.

## What I’d do next

Add authentication and an idempotency key for transfer creation. Use Terraform to provision a future cloud deployment.
