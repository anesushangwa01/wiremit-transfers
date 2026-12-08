const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateFee } = require('../src/fee');

const cases = [
  ['10.00', 1000, 200],
  ['50.00', 5000, 200],
  ['66.67', 6667, 200],
  ['100.00', 10000, 300],
  ['1000.00', 100000, 3000],
  ['100.50', 10050, 302],
];

for (const [amount, amountCents, expectedFeeCents] of cases) {
  test(`calculates the fee for USD ${amount}`, () => {
    assert.equal(calculateFee(amountCents), expectedFeeCents);
  });
}
