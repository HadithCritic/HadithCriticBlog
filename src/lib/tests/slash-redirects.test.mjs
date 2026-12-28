import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { slashRedirects } from '../../../scripts/site/lib/slash-redirects.mjs';

test('the redirect limit counts all rules after the first patterned rule', (t) => {
  const output = mkdtempSync(join(tmpdir(), 'hcb-redirects-'));
  t.after(() => rmSync(output, { recursive: true, force: true }));

  const redirects = join(output, '_redirects');
  const exact = ['/old-icon /icon.png 301', '/old-home / 301'];
  const patterned = Array.from({ length: 99 }, (_, index) => `/archive-${index}/* /archive/:splat 301`);
  const generate = () => slashRedirects().hooks['astro:build:done']({
    dir: pathToFileURL(output),
    logger: { info() {} },
  });

  writeFileSync(redirects, [...patterned, ...exact].join('\n'));
  assert.throws(generate, /101 dynamic rules \(limit 100\)/);

  writeFileSync(redirects, [...exact, ...patterned].join('\n'));
  assert.doesNotThrow(generate);
});
