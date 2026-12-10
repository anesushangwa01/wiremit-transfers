# Wiremit Transfers

## Architecture

![Wiremit Transfers architecture showing the browser, Wiremit app, PostgreSQL, and Docker volume](docs/architecture.jpg)

## 1. Start the app and database

Open Docker Desktop, then run these commands from the project folder.

```sh
cp -n .env.example .env
docker compose up --build -d
docker compose ps
curl -fsS http://localhost:3000/health
```

Look for `app` to be running and `db` to be healthy. The health check returns `{"status":"ok"}`. On the first start with an empty volume, PostgreSQL creates the tables and loads 3 customers, 4 recipients, and 10 sample transfers.

## 2. Show the transfer demo

Open [Wiremit Transfers](http://localhost:3000/).

1. Choose **Amara Moyo** as the sender and **Rudo Moyo** as the recipient.
2. Enter **50.00** and select **Create transfer**. Show the result and the new row in the history.

   **Amount $50.00 · Fee $2.00 · Total $52.00 · PENDING**

3. Change the amount to **9.99** and submit again to show the validation message.
4. Find the pending transfer from step 2. Choose **Cancel** under **Change status**, then click **Apply**. The history shows **CANCELLED**.

For a separate pending transfer, the same control also offers **Mark paid** and **Mark failed**.

## 3. Run the SQL reports

In Terminal, run all three reports from the project folder.

```sh
docker compose exec -T db psql -U wiremit -d wiremit -v ON_ERROR_STOP=1 < db/queries.sql
```

| Report | What to show |
| --- | --- |
| Pending transfers older than one hour | The sender, recipient, amount, and creation time, with the oldest transfers first. |
| Current-month totals by customer | Total transfer amounts and fees for the current Harare calendar month, including every status. |
| Customers with no transfers | Kuda Ncube appears in the seeded data. |

[View the SQL reports](db/queries.sql)

To inspect the database in Terminal, connect with `psql`.

```sh
docker compose exec db psql -U wiremit -d wiremit
```

At the database prompt, list the tables, view the latest transfers, and exit.

```sql
\dt
SELECT id, amount, fee, total, status FROM transfers ORDER BY id DESC LIMIT 5;
\q
```

## 4. Show the standalone fee demo and tests

Run these commands with Node.js 24 from the project folder.

```sh
node task2/fee-demo.js
node --test task2/fee-demo.test.js task2/wrong-function.test.js test/fee.test.js
```

The demo shows the expected and calculated fees for the five assignment amounts. To also run the transfer API tests, set up the separate test database once while Docker is running.

```sh
npm ci
docker compose exec -T db createdb -U wiremit wiremit_test
docker compose exec -T db psql -U wiremit -d wiremit_test -v ON_ERROR_STOP=1 < db/schema.sql
npm test
```

If `wiremit_test` is already set up, run `npm test` directly.

## 5. Stop the stack

```sh
docker compose down
```

The database volume keeps the saved transfers for the next run.
