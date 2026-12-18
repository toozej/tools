import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const args = ['./node_modules/vitest/vitest.mjs', ...process.argv.slice(2)];
const nodeMajor = Number(process.versions.node.split('.')[0]);
let nodePath = process.execPath;

if (nodeMajor < 26) {
  const runtime = spawnSync(
    'npm',
    ['exec', '--yes', '--package=node@26', '--', 'node', '-p', 'process.execPath'],
    { cwd: tmpdir(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
  );
  if (runtime.error || runtime.status !== 0) {
    console.error(runtime.error?.message ?? 'Could not obtain Node.js 26.');
    process.exit(runtime.status ?? 1);
  }
  nodePath = runtime.stdout.trim();
}

const result = spawnSync(nodePath, args, { stdio: 'inherit' });

if (result.error) {
  console.error(result.error.message);
}
process.exitCode = result.status ?? 1;
