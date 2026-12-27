import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const index = spawnSync(process.execPath, [fileURLToPath(new URL('../hadith/build-search-index.mjs', import.meta.url))], { stdio: 'inherit' });
if (index.error) throw index.error;
if (index.status !== 0) throw new Error('Hadith search index build failed');

// Pass this process's flags (the heap limit `npm run build` sets) on to Astro,
// which runs in its own process and would otherwise get Node's default heap.
const result = spawnSync(process.execPath, [
  ...process.execArgv,
  path.join(repoRoot, 'node_modules/astro/bin/astro.mjs'),
  'build',
  ...process.argv.slice(2)
], {
  cwd: repoRoot,
  stdio: 'inherit'
});
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`astro build exited with status ${result.status}`);
