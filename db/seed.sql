BEGIN;

INSERT INTO customers (name)
VALUES ('Amara Moyo'), ('Tariro Dube'), ('Kuda Ncube');

INSERT INTO recipients (name, customer_id)
SELECT sample.recipient_name, customers.id
FROM (VALUES
    ('Amara Moyo', 'Rudo Moyo'),
    ('Amara Moyo', 'Tendai Moyo'),
    ('Tariro Dube', 'Nyasha Dube'),
    ('Tariro Dube', 'Makanaka Dube')
) AS sample(customer_name, recipient_name)
JOIN customers ON customers.name = sample.customer_name;

WITH calendar AS (
    SELECT date_trunc('month', now() AT TIME ZONE 'Africa/Harare') AS month_start
)
INSERT INTO transfers (customer_id, recipient_id, amount, fee, total, status, created_at)
SELECT customers.id, recipients.id, sample.amount, sample.fee,
       sample.amount + sample.fee, sample.status, sample.created_at
FROM calendar
CROSS JOIN LATERAL (VALUES
    ('Amara Moyo', 'Rudo Moyo',    50.00,  2.00, 'PENDING',   now() - INTERVAL '2 hours'),
    ('Amara Moyo', 'Tendai Moyo', 100.00,  3.00, 'PAID',      now()),
    ('Amara Moyo', 'Rudo Moyo',   200.00,  6.00, 'FAILED',    now()),
    ('Amara Moyo', 'Tendai Moyo', 400.00, 12.00, 'PAID',      (month_start - INTERVAL '1 day') AT TIME ZONE 'Africa/Harare'),
    ('Amara Moyo', 'Rudo Moyo',    10.00,  2.00, 'CANCELLED', (month_start - INTERVAL '2 days') AT TIME ZONE 'Africa/Harare'),
    ('Tariro Dube', 'Nyasha Dube', 75.00,  2.25, 'PENDING',   now() - INTERVAL '15 minutes'),
    ('Tariro Dube', 'Makanaka Dube', 500.00, 15.00, 'PAID',   now()),
    ('Tariro Dube', 'Nyasha Dube',   150.00,  4.50, 'CANCELLED', now()),
    ('Tariro Dube', 'Makanaka Dube', 300.00,  9.00, 'FAILED', (month_start - INTERVAL '3 days') AT TIME ZONE 'Africa/Harare'),
    ('Tariro Dube', 'Nyasha Dube',   250.00,  7.50, 'PAID',   (month_start - INTERVAL '4 days') AT TIME ZONE 'Africa/Harare')
) AS sample(customer_name, recipient_name, amount, fee, status, created_at)
JOIN customers ON customers.name = sample.customer_name
JOIN recipients ON recipients.customer_id = customers.id
               AND recipients.name = sample.recipient_name;

COMMIT;
