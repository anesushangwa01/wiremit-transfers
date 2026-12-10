const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

test('the standalone demo prints the five expected and calculated fees', () => {
  const demo = path.join(__dirname, 'fee-demo.js');
  const output = execFileSync(process.execPath, [demo], { encoding: 'utf8' });

  assert.deepEqual(output.trim().split(/\r?\n/), [
    'Amount (USD) | Expected fee (USD) | Calculated fee (USD)',
    '10.00 | 2.00 | 2.00',
    '50.00 | 2.00 | 2.00',
    '66.67 | 2.00 | 2.00',
    '100.00 | 3.00 | 3.00',
    '1000.00 | 30.00 | 30.00',
  ]);
});
