import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

const e2eDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(e2eDir, '..');
const repoDir = path.resolve(frontendDir, '..');

const executablePath = chromium.executablePath();
if (existsSync(executablePath)) {
  console.log(`Chromium is already installed at ${executablePath}`);
  process.exit(0);
}

const result = spawnSync('pnpm --dir frontend exec playwright install --with-deps chromium', {
  cwd: repoDir,
  stdio: 'inherit',
  shell: true,
});
process.exit(result.status ?? 1);
