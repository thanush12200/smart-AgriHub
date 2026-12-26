import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { shortDate } from '../src/utils/dates.js';

test('a day keeps its date in every time zone', () => {
  assert.equal(shortDate('2026-12-26'), 'Sat 26 Dec');
  assert.equal(shortDate('2026-12-26T00:00:00.000Z'), 'Sat 26 Dec');
  assert.equal(shortDate('soon'), 'soon');
  for (const TZ of ['America/Los_Angeles', 'Asia/Kolkata', 'Pacific/Auckland']) {
    const lines = run(TZ, `import { shortDate, today } from './src/utils/dates.js';
      const now = new Date(); const two = (n) => String(n).padStart(2, '0');
      console.log(shortDate('2026-12-26')); console.log(today() === [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-'));`);
    assert.deepEqual(lines, ['Sat 26 Dec', 'true'], TZ);
  }
});

const run = (TZ, code) => execFileSync(process.execPath, ['--input-type=module', '-e', code], {
  cwd: new URL('..', import.meta.url), encoding: 'utf8', env: { TZ }
}).trim().split('\n');
