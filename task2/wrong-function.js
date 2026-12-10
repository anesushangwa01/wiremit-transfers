// Intentionally reproduces the original Task 2 bugs for the demo.
function calculateFeeWrong(amount) {
  let fee = amount * 0.3;
  if (fee < 2) {
    fee === 2; // The original comparison leaves the fee unchanged.
  }
  return Math.round(fee);
}

module.exports = { calculateFeeWrong };
