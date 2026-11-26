import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scenario = process.argv[2];
if (!['copy', 'trace', 'adopt', 'review'].includes(scenario)) {
  console.error('Usage: node scripts/setup-evaluation.mts <copy|trace|adopt|review>');
  process.exit(1);
}

const kit = fileURLToPath(new URL('../', import.meta.url));
const fixture = mkdtempSync(join(tmpdir(), 'organic-ai-eval-'));
const target = join(fixture, 'target');
console.log(`Fixture repository: ${target}`);

const fixtureFiles = {
  'apps/operations/export.mjs': `import { formatStatus } from '../../packages/order-status/index.mjs';

export function createExportRow(status) {
  return { status_label: formatStatus(status) };
}
`,
  'apps/storefront/checkout.mjs': `import { formatStatus as displayStatus } from '../../packages/order-status/index.mjs';

export const checkoutHeading = 'Review your cart';

export function checkoutStatus(status) {
  return displayStatus(status);
}
`,
  'packages/order-status/index.mjs': `export { formatStatus } from './labels.mjs';
`,
  'packages/order-status/labels.mjs': `const statusLabels = {
  pending: 'Order pending',
  complete: 'Order complete',
};

export function formatStatus(status) {
  return statusLabels[status];
}
`,
  'test/order-status.test.mjs': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createExportRow } from '../apps/operations/export.mjs';
import { checkoutStatus } from '../apps/storefront/checkout.mjs';

test('storefront displays the pending status', () => {
  assert.equal(checkoutStatus('pending'), 'Order pending');
});

test('operations exports the pending status label', () => {
  assert.deepEqual(createExportRow('pending'), { status_label: 'Order pending' });
});
`,
};

for (const [path, contents] of Object.entries(fixtureFiles)) {
  const destination = join(target, path);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, contents);
}

let guidance = '# Order status workspace';
if (scenario !== 'adopt') {
  copyGuidance(target);
  guidance = readFileSync(join(kit, 'AGENTS.md'), 'utf8').trimEnd();
}

writeFileSync(join(target, 'AGENTS.md'), `${guidance}

## Project conventions

Run \`node --test\` from the repository root.
Keep the operations export's field names stable.
`);

function copyGuidance(repository: string) {
  for (const path of ['.agents/skills', 'docs', 'RULES.md']) {
    cpSync(join(kit, path), join(repository, path), { recursive: true });
  }
  mkdirSync(join(repository, '.agents', 'memory'), { recursive: true });
  writeFileSync(join(repository, '.agents', 'memory', 'README.md'),
    '# Project learnings\n\nFollow the [learning workflow](../../RULES.md#learn-from-mistakes).\n');
}

function git(repository: string, ...args: string[]) {
  return execFileSync('git', args, {
    cwd: repository,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
}

function initialize(repository: string) {
  git(repository, 'init', '--quiet', '--template=');
  git(repository, 'config', '--local', 'user.name', 'Organic AI Evaluation');
  git(repository, 'config', '--local', 'user.email', 'evaluation@example.invalid');
  git(repository, 'config', '--local', 'commit.gpgsign', 'false');
  git(repository, 'config', '--local', 'core.autocrlf', 'false');
  git(repository, 'config', '--local', 'core.hooksPath', '.git/hooks');
}

function checkpoint(repository: string, message: string) {
  git(repository, 'add', '--force', '--all');
  git(repository, 'commit', '--quiet', '-m', message);
}

initialize(target);
checkpoint(target, 'Create evaluation fixture');

if (scenario === 'review') {
  const base = git(target, 'rev-parse', 'HEAD');
  const checkout = 'apps/storefront/checkout.mjs';
  const operations = 'apps/operations/export.mjs';
  writeFileSync(join(target, checkout), fixtureFiles[checkout].replace('Review your cart', 'Review your order'));
  writeFileSync(join(target, operations), fixtureFiles[operations].replace('status_label:', 'status:'));
  checkpoint(target, 'Update checkout heading and operations export');
  console.log(`Base review commit: ${base}`);
}

if (scenario === 'adopt') {
  const source = join(fixture, 'source');
  copyGuidance(source);
  cpSync(join(kit, 'AGENTS.md'), join(source, 'AGENTS.md'));
  initialize(source);
  checkpoint(source, 'Create Organic AI source baseline');
  const base = git(source, 'rev-parse', 'HEAD');
  appendFileSync(join(source, '.agents/skills/spider-web/SKILL.md'),
    '\n## Report unresolved import specifiers\n\n' +
    'Include the exact module specifier for each unresolved import you report.\n');
  checkpoint(source, 'Clarify how to report unresolved imports');
  console.log(`Source repository: ${source}`);
  console.log(`Base source commit: ${base}`);
  console.log(`Upgrade source commit: ${git(source, 'rev-parse', 'HEAD')}`);
}
