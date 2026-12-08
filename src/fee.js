function calculateFee(amountCents) {
  const percentageFeeCents = Math.round((amountCents * 3) / 100);
  return Math.max(200, percentageFeeCents);
}

module.exports = { calculateFee };
