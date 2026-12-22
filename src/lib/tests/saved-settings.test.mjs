/**
 * The privacy page promises to name everything the site saves in a browser.
 * These tests hold it to that: a new storage key fails here until it has a
 * name in saved-settings.ts and, if need be, a line in the policy.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { savedSentence } from '../saved-settings.ts';
import { DATA_USES, POLICY, POLICY_DATE } from '../../data/site/policy.ts';

const src = fileURLToPath(new URL('../../', import.meta.url));

const filesIn = (folder) => readdirSync(folder).flatMap((name) => {
  const file = path.join(folder, name);
  if (statSync(file).isDirectory()) return name === 'tests' ? [] : filesIn(file);
  return /\.(ts|js|astro)$/.test(name) ? [file] : [];
});

/** Keys written straight to localStorage, or held in a constant whose name ends in KEY. */
const keysIn = (code) => /localStorage/.test(code)
  ? [...code.matchAll(/(?:KEY\s*=\s*|localStorage\.(?:get|set)Item\(\s*)['"]([\w-]+)['"]/g)].map((match) => match[1])
  : [];

test('every key the site saves has a name on the privacy page', () => {
  const keys = new Set(['lib', 'components', 'pages'].flatMap((folder) => filesIn(path.join(src, folder))).flatMap((file) => keysIn(readFileSync(file, 'utf8'))));
  assert.ok(keys.size >= 4, `found only ${[...keys].join(', ')}`);
  for (const key of keys) assert.ok(!savedSentence([key]).includes(key), `"${key}" has no name in saved-settings.ts`);
});

test('the saved settings are read out as one sentence', () => {
  assert.equal(savedSentence([]), 'Nothing is saved in this browser.');
  assert.equal(savedSentence(['hc-tafsir-lang']), 'Saved in this browser now: the language in the tafsir readers.');
  assert.equal(savedSentence(['shamail-reading-mode', 'shamail-1-reading-mode']), 'Saved in this browser now: the page tone in the Shama\u2019il.');
  assert.match(savedSentence(['hc-history-last', 'hc-tafsir-lang', 'unknown']), /: the language in the tafsir readers, your last place in a History book, and \u201cunknown\u201d\.$/);
});

test('the policy keeps its public anchors, each used once', () => {
  const ids = POLICY.flatMap((section) => section.clauses.map((clause) => clause.id));
  assert.equal(new Set(ids).size, ids.length);
  const kept = ['no-accounts', 'contact-transmission', 'cookies-storage', 'data-erasure', 'security-infrastructure', 'archive-scope', 'network-conduct', 'original-material', 'classical-sources', 'evidentiary-ethos', 'errata-peer-review', 'external-repositories', 'no-warranty', 'liability-limits', 'revision-protocol'];
  for (const id of kept) assert.ok(ids.includes(id), `#${id} is gone`);
  assert.ok(DATA_USES.some((use) => use.id === 'settings'), 'the live line needs its row');
  assert.equal(new Date(`${POLICY_DATE.iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }), POLICY_DATE.text);
});
