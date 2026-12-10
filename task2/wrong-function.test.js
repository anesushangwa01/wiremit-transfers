const assert = require('node:assert/strict');
const { test } = require('node:test');
const { calculateFeeWrong } = require('./wrong-function');

test('wrong function produces incorrect fees for all five Task 2 amounts', () => {
  const amounts = [10, 50, 66.67, 100, 1000];
  const expectedFees = [2, 2, 2, 3, 30];
  const wrongFees = amounts.map(calculateFeeWrong);

  assert.deepEqual(wrongFees, [3, 15, 20, 30, 300]);
  for (const [index, fee] of wrongFees.entries()) {
    assert.notEqual(fee, expectedFees[index], `USD ${amounts[index]}`);
  }
});
