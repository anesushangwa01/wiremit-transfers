/*
 * Task 2 — Fix the fee calculation
 *
 * - The original multiplier 0.3 charged 30%. The required rate is 3%.
 * - The original fee == 2 compared values. Math.max enforces the $2.00
 *   minimum by choosing the larger of 200 cents and the percentage fee.
 * - The original round(fee) rounded to whole dollars. This function takes
 *   an amount in cents and rounds the percentage fee to the nearest cent.
 *
 * Expected USD amount -> USD fee
 * 10.00 -> 2.00, 50.00 -> 2.00, 66.67 -> 2.00,
 * 100.00 -> 3.00, 1000.00 -> 30.00.
 *
 * test/fee.test.js covers all five cases and checks that $3.015 rounds to $3.02.
 * In Task 3, POST /transfers uses this function and adds the fee to the
 * amount in cents before storing the amount, fee, and total in PostgreSQL.
 */
function calculateFee(amountCents) {
  const percentageFeeCents = Math.round((amountCents * 3) / 100);
  return Math.max(200, percentageFeeCents);
}

module.exports = { calculateFee };
