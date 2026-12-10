const { calculateFee } = require('../src/fee');

/*
 * Original Task 2 function supplied in the assignment
 *
 * def calculate_fee(amount):
 *     fee = amount * 0.3
 *     if fee < 2:
 *         fee == 2
 *     return round(fee)
 *
 * How the corrected demo works
 *
 * 1. Give calculateFee the amount in integer cents. For example, $66.67
 *    is passed as 6667.
 * 2. Calculate 3% of the amount. Multiplying 6667 by 3 and dividing by 100
 *    gives 200.01 cents. Math.round converts that to 200 cents.
 * 3. Apply the $2.00 minimum with Math.max(200, percentageFeeCents).
 *    For $50.00, the percentage fee is 150 cents, so the function returns
 *    200 cents. For $100.00, the percentage fee is 300 cents and stays 300.
 * 4. Divide the result by 100 and display it with two decimal places.
 *    The demo prints the expected and calculated fees side by side.
 *
 * The expected fees are fixed values from the assignment. The demo test
 * checks the printed results for all five amounts.
 */
const examples = [
  { amountCents: 1000, expectedCents: 200 },
  { amountCents: 5000, expectedCents: 200 },
  { amountCents: 6667, expectedCents: 200 },
  { amountCents: 10000, expectedCents: 300 },
  { amountCents: 100000, expectedCents: 3000 },
];

function formatUsd(cents) {
  return (cents / 100).toFixed(2);
}

console.log('Amount (USD) | Expected fee (USD) | Calculated fee (USD)');
for (const { amountCents, expectedCents } of examples) {
  console.log([
    formatUsd(amountCents),
    formatUsd(expectedCents),
    formatUsd(calculateFee(amountCents)),
  ].join(' | '));
}
