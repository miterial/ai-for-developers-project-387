import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const contractDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = path.resolve(contractDir, '..');

export const generatedOutputs = [
  path.join(contractDir, 'openapi'),
  path.join(repoDir, 'frontend', 'src', 'api', 'generated'),
];

const tspCli = path.join(
  path.dirname(require.resolve('@typespec/compiler/package.json')),
  'cmd',
  'tsp.js',
);

for (const output of generatedOutputs) {
  rmSync(output, { recursive: true, force: true });
}

const result = spawnSync(process.execPath, [tspCli, 'compile', '.', '--warn-as-error'], {
  cwd: contractDir,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
