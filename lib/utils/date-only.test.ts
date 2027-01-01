import { expect, test } from 'bun:test';

test('a date without a time keeps its day in any time zone', () => {
  for (const zone of ['America/Los_Angeles', 'Asia/Kolkata', 'UTC']) {
    const run = Bun.spawnSync(
      [
        process.execPath,
        '-e',
        "import { formatDateMedium } from './lib/utils/date-utils'; console.log(formatDateMedium('2026-09-19'))",
      ],
      { env: { ...process.env, TZ: zone } }
    );
    expect(run.stdout.toString().trim()).toBe('19 Sep 2026');
  }
});
