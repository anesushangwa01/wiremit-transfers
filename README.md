# Wiremit transfers

## Task 1 · PostgreSQL

From the repository root, copy the example environment and start PostgreSQL.

```sh
cp -n .env.example .env
docker compose up -d db
docker compose exec -T db psql -U wiremit -d wiremit -c 'SELECT 1;'
```

Once the readiness query returns `1`, load the schema and seed data once into the fresh database, then run the reports.

```sh
docker compose exec -T db psql -U wiremit -d wiremit -v ON_ERROR_STOP=1 < db/schema.sql
docker compose exec -T db psql -U wiremit -d wiremit -v ON_ERROR_STOP=1 < db/seed.sql
docker compose exec -T db psql -U wiremit -d wiremit -v ON_ERROR_STOP=1 < db/queries.sql
```

The seed contains 3 customers, 4 recipients, and 10 transfers.

- **Pending transfers older than one hour.** Immediately after seeding, Amara Moyo's two-hour-old transfer to Rudo Moyo appears. Tariro Dube's 15-minute-old transfer is too recent.
- **Monthly totals.** The report includes all statuses in the current calendar month in Africa/Harare. Last month's transfers are excluded. When both pending transfers fall in the current month, Tariro Dube ranks first with USD 725.00 in amounts and USD 21.75 in fees, followed by Amara Moyo with USD 350.00 and USD 11.00. Near the start of the month, a pending transfer can still fall in the previous month and its amount and fee are excluded.
- **Customers with no transfers.** Kuda Ncube appears because no transfer references that customer.

The composite foreign key on transfers ensures the saved recipient belongs to the sending customer.
