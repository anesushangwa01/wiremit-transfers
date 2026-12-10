const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.POSTGRES_DB = 'wiremit_test';
const app = require('../src/app');
const pool = require('../src/db');

let customerId;
let recipientId;

before(async () => {
  const customer = await pool.query(
    'INSERT INTO customers (name) VALUES ($1) RETURNING id',
    ['Test Customer'],
  );
  customerId = customer.rows[0].id;
  const recipient = await pool.query(
    'INSERT INTO recipients (name, customer_id) VALUES ($1, $2) RETURNING id',
    ['Test Recipient', customerId],
  );
  recipientId = recipient.rows[0].id;
});

after(async () => {
  try {
    if (customerId !== undefined) {
      await pool.query('DELETE FROM transfers WHERE customer_id = $1', [customerId]);
      await pool.query('DELETE FROM recipients WHERE customer_id = $1', [customerId]);
      await pool.query('DELETE FROM customers WHERE id = $1', [customerId]);
    }
  } finally {
    await pool.end();
  }
});

test('lists demo customers with their saved recipients', async () => {
  const { body } = await request(app).get('/demo/customers').expect(200);
  assert.deepEqual(body.find(({ id }) => id === customerId), {
    id: customerId,
    name: 'Test Customer',
    recipients: [{ id: recipientId, name: 'Test Recipient' }],
  });
});

test('creates a pending transfer with the correct fee and total', async () => {
  const { body } = await request(app)
    .post('/transfers')
    .send({ customerId, recipientId, amount: 50 })
    .expect(201);

  assert.equal(body.amount, '50.00');
  assert.equal(body.fee, '2.00');
  assert.equal(body.total, '52.00');
  assert.equal(body.status, 'PENDING');
});

test('rejects an amount below USD 10.00', async () => {
  const { body } = await request(app)
    .post('/transfers')
    .send({ customerId, recipientId, amount: 9.99 })
    .expect(400);

  assert.equal(body.error, 'Enter an amount between $10.00 and $1,000.00 USD.');
});

test('cancels a pending transfer once', async () => {
  const { body: transfer } = await request(app)
    .post('/transfers')
    .send({ customerId, recipientId, amount: 50 })
    .expect(201);

  const path = `/transfers/${transfer.id}/cancel`;
  const { body } = await request(app).patch(path).expect(200);
  assert.equal(body.status, 'CANCELLED');

  await request(app).patch(path).expect(409);
});

for (const status of ['PAID', 'FAILED', 'CANCELLED']) {
  test(`changes a pending transfer to ${status} only once`, async () => {
    const { body: transfer } = await request(app)
      .post('/transfers')
      .send({ customerId, recipientId, amount: 50 })
      .expect(201);
    const path = `/transfers/${transfer.id}/status`;

    await request(app).patch(path).send({ status: 'PENDING' }).expect(400);
    const { body } = await request(app).patch(path).send({ status }).expect(200);
    assert.equal(body.status, status);
    await request(app).patch(path).send({ status: 'FAILED' }).expect(409);
  });
}
