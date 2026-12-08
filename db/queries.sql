-- Pending transfers older than one hour.
SELECT t.id, c.name AS customer_name, r.name AS recipient_name,
       t.amount, t.created_at
FROM transfers AS t
JOIN customers AS c ON c.id = t.customer_id
JOIN recipients AS r ON r.customer_id = t.customer_id AND r.id = t.recipient_id
WHERE t.status = 'PENDING'
  AND t.created_at < now() - INTERVAL '1 hour'
ORDER BY t.created_at, t.id;

-- Current Harare calendar month, including all transfer statuses.
WITH calendar AS (
    SELECT date_trunc('month', now() AT TIME ZONE 'Africa/Harare') AS month_start
)
SELECT c.id AS customer_id, c.name AS customer_name,
       SUM(t.amount) AS total_amount, SUM(t.fee) AS total_fees
FROM transfers AS t
JOIN customers AS c ON c.id = t.customer_id
CROSS JOIN calendar
WHERE t.created_at >= (month_start AT TIME ZONE 'Africa/Harare')
  AND t.created_at < ((month_start + INTERVAL '1 month') AT TIME ZONE 'Africa/Harare')
GROUP BY c.id, c.name
ORDER BY total_amount DESC, c.id;

-- Customers with no transfers in any status.
SELECT c.id, c.name
FROM customers AS c
WHERE NOT EXISTS (
    SELECT 1 FROM transfers AS t WHERE t.customer_id = c.id
)
ORDER BY c.id;
