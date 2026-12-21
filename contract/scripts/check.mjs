import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import SwaggerParser from '@apidevtools/swagger-parser';

const require = createRequire(import.meta.url);
const contractDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = path.resolve(contractDir, '..');
const frontendDir = path.join(repoDir, 'frontend');
const frontendSrcDir = path.join(frontendDir, 'src');

const expectedOutputs = [
  {
    label: 'OpenAPI document',
    generatedDir: path.join(contractDir, 'openapi'),
    optionKey: '@typespec/openapi3.emitter-output-dir',
    openapiFile: 'meetme.openapi.yaml',
  },
  {
    label: 'TypeScript client SDK',
    generatedDir: path.join(frontendSrcDir, 'api', 'generated'),
    optionKey: '@typespec/http-client-js.emitter-output-dir',
  },
];

const tspCli = path.join(
  path.dirname(require.resolve('@typespec/compiler/package.json')),
  'cmd',
  'tsp.js',
);

function listFiles(root) {
  if (!existsSync(root)) {
    return [];
  }
  const files = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function compareDirectory(expectedDir, actualDir, label) {
  const expectedFiles = new Set(
    listFiles(expectedDir).map((file) => path.relative(expectedDir, file).split(path.sep).join('/')),
  );
  const actualFiles = new Set(
    listFiles(actualDir).map((file) => path.relative(actualDir, file).split(path.sep).join('/')),
  );

  const differences = [];
  for (const relative of [...expectedFiles].sort()) {
    if (!actualFiles.has(relative)) {
      differences.push(`missing checked-in file: ${relative}`);
      continue;
    }
    const expected = readFileSync(path.join(expectedDir, relative));
    const actual = readFileSync(path.join(actualDir, relative));
    if (!expected.equals(actual)) {
      differences.push(`outdated checked-in file: ${relative}`);
    }
  }
  for (const relative of [...actualFiles].sort()) {
    if (!expectedFiles.has(relative)) {
      differences.push(`unexpected file in checked-in output: ${relative}`);
    }
  }

  if (differences.length > 0) {
    console.error(`${label} is not reproducible from the TypeSpec contract:`);
    for (const difference of differences) {
      console.error(`  - ${difference}`);
    }
    return false;
  }
  return true;
}

const productionExtensions = new Set(['.ts', '.tsx', '.js', '.jsx']);
const fetchTransportPath = path.join(frontendSrcDir, 'api', 'httpTransport.ts');
const directRequestPatterns = [
  {
    label: 'direct request to /api bypassing the generated SDK',
    pattern: /(?:^|["'`\s(])\/api(?:\/|["'`?#]|$)/,
    transportAllowed: false,
  },
  {
    label: 'direct fetch call bypassing the generated SDK',
    pattern: /\bfetch\s*\(/,
    transportAllowed: true,
  },
  {
    label: 'direct XMLHttpRequest bypassing the generated SDK',
    pattern: /\bnew\s+XMLHttpRequest\b/,
    transportAllowed: true,
  },
  {
    label: 'direct WebSocket usage bypassing the generated SDK',
    pattern: /\bnew\s+WebSocket\b/,
    transportAllowed: false,
  },
  {
    label: 'direct EventSource usage bypassing the generated SDK',
    pattern: /\bnew\s+EventSource\b/,
    transportAllowed: false,
  },
  {
    label: 'direct navigator.sendBeacon call bypassing the generated SDK',
    pattern: /\bnavigator\s*\.\s*sendBeacon\s*\(/,
    transportAllowed: false,
  },
  {
    label: 'direct axios usage bypassing the generated SDK',
    pattern: /\baxios\b/,
    transportAllowed: false,
  },
];
const generatedSdkImportPattern =
  /(?:from|import)\s*\(?\s*["'][^"']*(?:\/generated\/|\.\/generated\/)[^"']*["']/;

function isProductionSource(file) {
  const relative = path.relative(frontendSrcDir, file).split(path.sep).join('/');
  if (relative.startsWith('api/generated/')) {
    return false;
  }
  if (relative.startsWith('test/')) {
    return false;
  }
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) {
    return false;
  }
  return productionExtensions.has(path.extname(relative));
}

function checkFrontendApiUsage() {
  const violations = [];
  let usesGeneratedSdk = false;
  for (const file of listFiles(frontendSrcDir).filter(isProductionSource)) {
    const relative = path.relative(repoDir, file).split(path.sep).join('/');
    const content = readFileSync(file, 'utf8');
    const isFetchTransport = file === fetchTransportPath;
    if (generatedSdkImportPattern.test(content)) {
      usesGeneratedSdk = true;
    }
    for (const { label, pattern, transportAllowed } of directRequestPatterns) {
      if (transportAllowed && isFetchTransport) {
        continue;
      }
      if (pattern.test(content)) {
        violations.push(`${relative}: ${label}`);
      }
    }
  }

  if (!usesGeneratedSdk) {
    violations.push('production frontend code does not import the generated client SDK');
  }

  if (violations.length > 0) {
    console.error('Frontend production code must call the API only through the generated SDK:');
    for (const violation of violations) {
      console.error(`  - ${violation}`);
    }
    return false;
  }
  return true;
}

function compileGeneratedSdk() {
  const tscCli = path.join(frontendDir, 'node_modules', 'typescript', 'bin', 'tsc');
  const generatedTsconfig = path.join(frontendSrcDir, 'api', 'generated', 'tsconfig.json');
  const compileResult = spawnSync(
    process.execPath,
    [tscCli, '--noEmit', '-p', generatedTsconfig, '--types', 'node', '--skipLibCheck'],
    {
      cwd: frontendDir,
      encoding: 'utf8',
    },
  );
  if (compileResult.status !== 0) {
    process.stdout.write(compileResult.stdout ?? '');
    process.stderr.write(compileResult.stderr ?? '');
    console.error('Generated TypeScript SDK failed to compile.');
    return false;
  }
  return true;
}

const tempDir = mkdtempSync(path.join(os.tmpdir(), 'meetme-contract-check-'));
let succeeded = true;

try {
  const options = expectedOutputs.flatMap((output, index) => {
    const target = path.join(tempDir, `output-${index}`);
    output.tempDir = target;
    return ['--option', `${output.optionKey}=${target}`];
  });

  const compileResult = spawnSync(
    process.execPath,
    [tspCli, 'compile', '.', '--warn-as-error', ...options],
    {
      cwd: contractDir,
      encoding: 'utf8',
    },
  );
  if (compileResult.status !== 0) {
    process.stdout.write(compileResult.stdout ?? '');
    process.stderr.write(compileResult.stderr ?? '');
    console.error('TypeSpec compilation failed.');
    succeeded = false;
  } else {
    for (const output of expectedOutputs) {
      if (!compareDirectory(output.tempDir, output.generatedDir, output.label)) {
        succeeded = false;
      }
    }

    const openapiPath = path.join(expectedOutputs[0].tempDir, expectedOutputs[0].openapiFile);
    if (!existsSync(openapiPath) || !statSync(openapiPath).isFile()) {
      console.error('OpenAPI document was not emitted.');
      succeeded = false;
    } else {
      try {
        await SwaggerParser.validate(openapiPath);
      } catch (error) {
        console.error(`OpenAPI validation failed: ${error.message}`);
        succeeded = false;
      }
    }

    if (!compileGeneratedSdk()) {
      succeeded = false;
    }

    if (!checkFrontendApiUsage()) {
      succeeded = false;
    }
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}

if (!succeeded) {
  console.error('Run `mise run generate` after editing the TypeSpec contract or frontend API usage.');
  process.exit(1);
}

console.log(
  'Contract check passed: OpenAPI document and client SDK are current, valid, compile, and are used by production frontend code.',
);
