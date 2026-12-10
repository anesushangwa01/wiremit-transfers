const express = require('express');
const path = require('node:path');
const pool = require('./db');
const { calculateFee } = require('./fee');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const statuses = ['PENDING', 'PAID', 'FAILED', 'CANCELLED'];

function isId(value) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

app.get('/demo/customers', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.name,
            COALESCE(json_agg(json_build_object('id', r.id, 'name', r.name) ORDER BY r.name, r.id)
              FILTER (WHERE r.id IS NOT NULL), '[]'::json) AS recipients
     FROM customers AS c
     LEFT JOIN recipients AS r ON r.customer_id = c.id
     GROUP BY c.id
     ORDER BY c.name, c.id`,
  );
  res.json(rows);
});

app.post('/transfers', async (req, res) => {
  const { customerId, recipientId, amount } = req.body ?? {};
  if (!isId(customerId) || !isId(recipientId)) {
    return res.status(400).json({ error: 'customerId and recipientId must be positive integer IDs' });
  }

  if (typeof amount !== 'number' || amount < 10 || amount > 1000) {
    return res.status(400).json({ error: 'amount must be a JSON number between USD 10.00 and 1000.00' });
  }
  const amountCents = Math.round(amount * 100);
  if (amountCents / 100 !== amount) {
    return res.status(400).json({ error: 'amount must have at most two decimal places' });
  }

  const customer = await pool.query('SELECT 1 FROM customers WHERE id = $1', [customerId]);
  if (!customer.rowCount) {
    return res.status(400).json({ error: 'Customer does not exist' });
  }

  const recipient = await pool.query(
    'SELECT 1 FROM recipients WHERE customer_id = $1 AND id = $2',
    [customerId, recipientId],
  );
  const ownershipError = { error: 'Recipient does not belong to this customer' };
  if (!recipient.rowCount) {
    return res.status(400).json(ownershipError);
  }

  const feeCents = calculateFee(amountCents);
  try {
    const { rows } = await pool.query(
      `INSERT INTO transfers (customer_id, recipient_id, amount, fee, total)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [customerId, recipientId, amountCents / 100, feeCents / 100, (amountCents + feeCents) / 100],
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    if (error.constraint === 'transfers_recipient_owner_fkey') {
      return res.status(400).json(ownershipError);
    }
    throw error;
  }
});

app.get('/transfers/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!isId(id)) {
    return res.status(400).json({ error: 'Invalid transfer ID' });
  }
  const { rows } = await pool.query('SELECT * FROM transfers WHERE id = $1', [id]);
  if (!rows.length) {
    return res.status(404).json({ error: 'Transfer does not exist' });
  }
  return res.json(rows[0]);
});

app.get('/customers/:id/transfers', async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.query;
  if (!isId(id)) {
    return res.status(400).json({ error: 'Invalid customer ID' });
  }
  if (status !== undefined && !statuses.includes(status)) {
    return res.status(400).json({ error: 'status must be PENDING, PAID, FAILED or CANCELLED' });
  }
  const { rows } = await pool.query(
    `SELECT * FROM transfers
     WHERE customer_id = $1 AND ($2::text IS NULL OR status = $2)
     ORDER BY created_at DESC, id DESC`,
    [id, status ?? null],
  );
  return res.json(rows);
});

async function updatePendingTransfer(req, res, status, action) {
  const id = Number(req.params.id);
  if (!isId(id)) {
    return res.status(400).json({ error: 'Invalid transfer ID' });
  }
  const { rows } = await pool.query(
    `UPDATE transfers SET status = $2
     WHERE id = $1 AND status = 'PENDING'
     RETURNING *`,
    [id, status],
  );
  if (rows.length) {
    return res.json(rows[0]);
  }
  const transfer = await pool.query('SELECT 1 FROM transfers WHERE id = $1', [id]);
  if (!transfer.rowCount) {
    return res.status(404).json({ error: 'Transfer does not exist' });
  }
  return res.status(409).json({ error: `Only pending transfers can be ${action}` });
}

app.patch('/transfers/:id/cancel', (req, res) => (
  updatePendingTransfer(req, res, 'CANCELLED', 'cancelled')
));

app.patch('/transfers/:id/status', (req, res) => {
  const { status } = req.body ?? {};
  if (!['PAID', 'FAILED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ error: 'status must be PAID, FAILED or CANCELLED' });
  }
  return updatePendingTransfer(req, res, status, 'updated');
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'JSON body is too large' });
  }
  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
