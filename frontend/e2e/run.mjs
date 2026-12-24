import { spawn, spawnSync } from 'node:child_process';
import {
  createWriteStream,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createConnection, createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

import { runScenario } from './scenario.mjs';

const e2eDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(e2eDir, '..');
const repoDir = path.resolve(frontendDir, '..');
const isWindows = process.platform === 'win32';
const LOCAL_HOST = '127.0.0.1';

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function getFreePorts(count) {
  const servers = [];
  try {
    for (let index = 0; index < count; index += 1) {
      const server = createServer();
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, LOCAL_HOST, resolve);
      });
      servers.push(server);
    }
    return servers.map((server) => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        throw new Error('Could not determine a free port');
      }
      return address.port;
    });
  } finally {
    await Promise.all(
      servers.map(
        (server) =>
          new Promise((resolve) => {
            server.close(resolve);
          }),
      ),
    );
  }
}

function waitForExit(child, timeoutMs) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const onExit = () => {
      clearTimeout(timer);
      resolve(true);
    };
    const timer = setTimeout(() => {
      child.off('exit', onExit);
      resolve(false);
    }, timeoutMs);
    child.once('exit', onExit);
  });
}

function spawnLoggedProcess(command, { cwd, env, logFile }) {
  const logStream = createWriteStream(logFile, { flags: 'a' });
  const child = isWindows
    ? spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', command], {
        cwd,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
    : spawn('/bin/sh', ['-c', command], {
        cwd,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: true,
      });
  child.stdout.pipe(logStream, { end: false });
  child.stderr.pipe(logStream, { end: false });
  return { child, logStream };
}

async function stopLoggedProcess(processHandle) {
  if (processHandle === undefined) {
    return;
  }
  const { child, logStream } = processHandle;
  if (child.exitCode === null && child.signalCode === null) {
    if (isWindows) {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        // The process group may already have exited.
      }
      const exited = await waitForExit(child, 5000);
      if (!exited) {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch {
          // The process group may already have exited.
        }
      }
    }
    await waitForExit(child, 10000);
  }
  if (!logStream.writableEnded) {
    logStream.end();
  }
}

function waitForPortClosed(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = createConnection({ host: LOCAL_HOST, port });
      const retry = () => {
        socket.destroy();
        if (Date.now() >= deadline) {
          reject(new Error(`Timed out waiting for port ${port} to close`));
          return;
        }
        setTimeout(attempt, 200);
      };
      socket.once('connect', retry);
      socket.once('error', () => {
        socket.destroy();
        resolve();
      });
    };
    attempt();
  });
}

async function waitForHttp(url, check, { timeoutMs, processHandle, description }) {
  const deadline = Date.now() + timeoutMs;
  let lastError = new Error('No response yet');
  while (Date.now() < deadline) {
    if (
      processHandle !== undefined &&
      (processHandle.child.exitCode !== null || processHandle.child.signalCode !== null)
    ) {
      throw new Error(`${description} process exited before becoming ready`);
    }
    try {
      const response = await fetch(url);
      if (await check(response)) {
        return;
      }
      lastError = new Error(`Unexpected response status ${response.status}`);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    await sleep(400);
  }
  throw new Error(
    `Timed out waiting for ${description} at ${url}: ${lastError.message}`,
  );
}

function resolveCheckedOutSha() {
  const result = spawnSync('git', ['rev-parse', 'HEAD'], {
    cwd: repoDir,
    encoding: 'utf8',
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

function writeReport({ status, error }) {
  const reportPath = process.env.MEETME_E2E_REPORT;
  if (!reportPath) {
    return;
  }
  const pullRequest =
    process.env.MEETME_E2E_PR_NUMBER ?? process.env.GITHUB_EVENT_PULL_REQUEST_NUMBER;
  const report = {
    scenario: 'real-app browser scenario',
    status,
    headSha: process.env.MEETME_E2E_HEAD_SHA ?? resolveCheckedOutSha(),
    checkedOutSha: resolveCheckedOutSha(),
    pullRequest: pullRequest ? Number(pullRequest) : null,
    event: process.env.GITHUB_EVENT_NAME ?? null,
    ref: process.env.GITHUB_REF ?? null,
    runId: process.env.GITHUB_RUN_ID ?? null,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    completedAt: new Date().toISOString(),
    ...(error instanceof Error ? { error: error.message } : {}),
  };
  const resolvedPath = path.resolve(reportPath);
  mkdirSync(path.dirname(resolvedPath), { recursive: true });
  writeFileSync(resolvedPath, `${JSON.stringify(report, null, 2)}\n`);
}

function printLogTail(label, logFile) {
  try {
    const lines = readFileSync(logFile, 'utf8').trimEnd().split(/\r?\n/);
    console.error(`\n--- ${label} (last 60 lines) ---`);
    console.error(lines.slice(-60).join('\n'));
  } catch {
    // There may be no log file yet.
  }
}

async function removeDirectory(directory) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      rmSync(directory, { recursive: true, force: true });
      return;
    } catch (error) {
      if (attempt === 19) {
        throw error;
      }
      await sleep(300);
    }
  }
}

async function main() {
  const tempDir = mkdtempSync(path.join(os.tmpdir(), 'meetme-e2e-'));
  const logDir = path.join(tempDir, 'logs');
  const backendLog = path.join(logDir, 'backend.log');
  const frontendLog = path.join(logDir, 'frontend.log');
  const [backendPort, frontendPort] = await getFreePorts(2);
  const databasePath = path.join(tempDir, 'booking').replaceAll('\\', '/');
  const datasourceUrl = `jdbc:h2:file:${databasePath};LOCK_TIMEOUT=10000`;
  const httpScheme = 'http';
  const backendUrl = `${httpScheme}://${LOCAL_HOST}:${backendPort}`;
  const frontendUrl = `${httpScheme}://${LOCAL_HOST}:${frontendPort}`;

  mkdirSync(logDir, { recursive: true });

  let browser;
  let backend;
  let frontend;
  let status = 'failed';
  let failure;

  const startBackend = () =>
    spawnLoggedProcess('mvn -B -q -f backend/pom.xml spring-boot:run', {
      cwd: repoDir,
      env: {
        ...process.env,
        SERVER_PORT: String(backendPort),
        SPRING_DATASOURCE_URL: datasourceUrl,
      },
      logFile: backendLog,
    });

  const waitForBackend = () =>
    waitForHttp(`${backendUrl}/api/meeting-types`, async (response) => response.status === 200, {
      timeoutMs: 120000,
      processHandle: backend,
      description: 'Spring Boot backend',
    });

  const restartBackend = async () => {
    await stopLoggedProcess(backend);
    backend = undefined;
    await waitForPortClosed(backendPort, 15000);
    backend = startBackend();
    await waitForBackend();
  };

  try {
    backend = startBackend();
    frontend = spawnLoggedProcess(
      `pnpm --dir frontend exec vite --host ${LOCAL_HOST} --port ${frontendPort} --strictPort`,
      {
        cwd: repoDir,
        env: {
          ...process.env,
          MEETME_API_PROXY_TARGET: backendUrl,
        },
        logFile: frontendLog,
      },
    );

    await Promise.all([
      waitForBackend(),
      waitForHttp(`${frontendUrl}/`, async (response) => response.status === 200, {
        timeoutMs: 60000,
        processHandle: frontend,
        description: 'Vite frontend',
      }),
      waitForHttp(`${frontendUrl}/api/meeting-types`, async (response) => response.status === 200, {
        timeoutMs: 60000,
        processHandle: frontend,
        description: 'Vite API proxy',
      }),
    ]);

    browser = await chromium.launch({ headless: true });
    await runScenario({ browser, baseURL: frontendUrl, restartBackend });
    console.log('Real-app browser scenario passed.');
    status = 'passed';
  } catch (error) {
    failure = error;
    await stopLoggedProcess(frontend);
    await stopLoggedProcess(backend);
    printLogTail('backend', backendLog);
    printLogTail('frontend', frontendLog);
    throw error;
  } finally {
    try {
      if (browser !== undefined) {
        await browser.close().catch(() => undefined);
      }
      await stopLoggedProcess(frontend);
      await stopLoggedProcess(backend);
      await removeDirectory(tempDir);
    } finally {
      writeReport({ status, error: failure });
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
