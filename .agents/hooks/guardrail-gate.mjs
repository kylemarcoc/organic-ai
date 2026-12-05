import fs from 'node:fs';
import path from 'node:path';

const READ_TOOLS = new Set(['read_file', 'view_file']);
const EXEMPT_ROOT_FILES = new Set([
  'AGENTS.md',
  'RULES.md',
  'README.md',
  'CHANGELOG.md',
  'LICENSE',
]);

const CONTENT_RULES = [
  { pattern: /@base-ui\/react/, guardrail: 'docs/guardrails/frontend/libraries/base-ui.md' },
  { pattern: /['"]lucide-react(?:\/[^'"]+)?['"]/, guardrail: 'docs/guardrails/frontend/libraries/lucide-react.md' },
  { pattern: /@tanstack\/react-table/, guardrail: 'docs/guardrails/frontend/libraries/tanstack-table.md' },
  { pattern: /@tanstack\/react-virtual/, guardrail: 'docs/guardrails/frontend/libraries/tanstack-virtual.md' },
  { pattern: /@tanstack\/react-router/, guardrail: 'docs/guardrails/frontend/libraries/tanstack-router.md' },
  { pattern: /['"]react-router(?:-dom|\/[^'"]+)?['"]/, guardrail: 'docs/guardrails/frontend/libraries/react-router.md' },
  { pattern: /@reduxjs\/toolkit\/query/, guardrail: 'docs/guardrails/frontend/libraries/rtk-query.md' },
  { pattern: /['"](?:@reduxjs\/toolkit|react-redux)['"]/, guardrail: 'docs/guardrails/frontend/libraries/redux-toolkit.md' },
  { pattern: /['"]motion\/react(?:-[^'"]+)?['"]/, guardrail: 'docs/guardrails/frontend/libraries/motion.md' },
  { pattern: /['"]react-hook-form['"]/, guardrail: 'docs/guardrails/frontend/libraries/react-hook-form.md' },
  { pattern: /['"](?:i18next|react-i18next|react-intl|@lingui\/[^'"]+)['"]/, guardrail: 'docs/guardrails/frontend/design/i18n.md' },
  {
    pattern: /(?:\bfrom\s+|\bimport(?:\s*\(\s*|\s+)|\brequire\s*\(\s*)['"]@?stripe(?:\/[^'"]*)?['"]/,
    guardrail: 'docs/guardrails/product/payments-and-billing.md',
  },
  { pattern: /\bfrom\s+['"]zod(?:\/[^'"]+)?['"]/, guardrail: 'docs/guardrails/shared/zod.md' },
  { pattern: /\bfrom\s+['"]axios['"]/, guardrail: 'docs/guardrails/shared/axios.md' },
  { pattern: /\bfrom\s+['"]zustand(?:\/[^'"]*)?['"]/, guardrail: 'docs/guardrails/frontend/libraries/zustand.md' },
  { pattern: /@tanstack\/react-query/, guardrail: 'docs/guardrails/frontend/libraries/tanstack-query.md' },
  {
    pattern: /\b(?:dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|postMessage|Content-Security-Policy)\b/,
    guardrail: 'docs/guardrails/frontend/engineering/security.md',
  },
  {
    pattern: /application\/ld\+json|rel=["']canonical["']|property=["']og:|gtag\s*\(/i,
    guardrail: 'docs/guardrails/product/seo-and-analytics.md',
  },
];

function emit(result) {
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

function warn(message) {
  process.stderr.write(`[guardrail-gate] ${message}\n`);
}

function normalizeForCompare(filePath) {
  const normalized = path.resolve(filePath).replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function toWorkspaceRel(filePath, workspaceRoot) {
  if (!filePath) return null;
  const resolved = path.isAbsolute(filePath)
    ? path.resolve(filePath)
    : path.resolve(workspaceRoot, filePath);
  const rel = path.relative(workspaceRoot, resolved);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    return null;
  }
  return rel.replace(/\\/g, '/');
}

function unwrapArgString(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'string') return parsed;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function isExcluded(fileName, excludeList) {
  for (const pattern of excludeList ?? []) {
    if (fileName === pattern) return true;
    try {
      if (new RegExp(`^(?:${pattern})$`).test(fileName)) return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      warn(`ignoring malformed exclude pattern "${pattern}": ${detail}`);
    }
  }
  return false;
}

function loadActiveGuardrails(workspaceRoot) {
  const rulesJsonPath = path.join(workspaceRoot, '.agents', 'rules.json');
  if (!fs.existsSync(rulesJsonPath)) return new Set();

  let config;
  try {
    config = JSON.parse(fs.readFileSync(rulesJsonPath, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    warn(`failed to parse .agents/rules.json (${detail}); failing open.`);
    return new Set();
  }

  const active = new Set();
  for (const entry of config.entries ?? []) {
    if (!entry?.path) continue;
    const dirAbs = path.resolve(workspaceRoot, entry.path);
    if (!fs.existsSync(dirAbs)) continue;

    let dirents;
    try {
      dirents = fs.readdirSync(dirAbs, { withFileTypes: true });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      warn(`failed to read guardrail directory "${entry.path}" (${detail}); skipping.`);
      continue;
    }

    for (const dirent of dirents) {
      if (!dirent.isFile() || !dirent.name.endsWith('.md') || dirent.name === 'README.md') {
        continue;
      }
      if (isExcluded(dirent.name, entry.exclude)) continue;
      const rel = toWorkspaceRel(path.join(dirAbs, dirent.name), workspaceRoot);
      if (rel) active.add(rel);
    }
  }
  return active;
}

function normalizeRelKey(relPath) {
  return process.platform === 'win32' ? relPath.toLowerCase() : relPath;
}

function readDepsFromPackageJson(pkgPath, deps) {
  if (!fs.existsSync(pkgPath)) return;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    for (const key of Object.keys(pkg.dependencies ?? {})) deps.add(key);
    for (const key of Object.keys(pkg.devDependencies ?? {})) deps.add(key);
  } catch {
    // Ignore unreadable or malformed package.json files.
  }
}

function readPackageDepsForPath(workspaceRoot, relPath) {
  const deps = new Set();
  const rootNorm = normalizeForCompare(workspaceRoot);
  if (relPath) {
    let dir = path.dirname(path.resolve(workspaceRoot, relPath));
    while (true) {
      const dirNorm = normalizeForCompare(dir);
      if (dirNorm !== rootNorm && !dirNorm.startsWith(`${rootNorm}/`)) break;
      readDepsFromPackageJson(path.join(dir, 'package.json'), deps);
      if (dirNorm === rootNorm) break;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } else {
    readDepsFromPackageJson(path.join(workspaceRoot, 'package.json'), deps);
  }
  return deps;
}

function collectReadPaths(transcriptPath, workspaceRoot) {
  const readPaths = new Set();
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return null;

  let raw;
  try {
    raw = fs.readFileSync(transcriptPath, 'utf8');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    warn(`failed to read transcript (${detail}); failing open.`);
    return null;
  }

  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const calls = Array.isArray(entry.tool_calls) ? entry.tool_calls : [];
    for (const call of calls) {
      if (!READ_TOOLS.has(call?.name)) continue;
      const rawPath = unwrapArgString(call.args?.Path ?? call.args?.AbsolutePath ?? '');
      const rel = toWorkspaceRel(rawPath, workspaceRoot);
      if (rel) readPaths.add(normalizeRelKey(rel));
    }
  }
  return readPaths;
}

function extractPayloadText(args) {
  const parts = [];
  for (const key of ['Content', 'CodeContent', 'Replacement']) {
    if (typeof args[key] === 'string') parts.push(args[key]);
  }
  if (Array.isArray(args.Edits)) {
    for (const edit of args.Edits) {
      if (typeof edit?.Replacement === 'string') parts.push(edit.Replacement);
    }
  }
  if (Array.isArray(args.ReplacementChunks)) {
    for (const chunk of args.ReplacementChunks) {
      if (typeof chunk?.ReplacementContent === 'string') parts.push(chunk.ReplacementContent);
    }
  }
  return parts.join('\n');
}

function readExistingTarget(targetAbs) {
  if (!fs.existsSync(targetAbs)) return '';
  try {
    const stat = fs.statSync(targetAbs);
    if (!stat.isFile() || stat.size > 512 * 1024) return '';
    return fs.readFileSync(targetAbs, 'utf8');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    warn(`could not read existing target "${targetAbs}" (${detail}); scanning edit payload only.`);
    return '';
  }
}

function addRequiredForPath(relPath, content, activeGuardrails, required, packageDeps) {
  const add = (guardrail) => {
    if (activeGuardrails.has(guardrail)) required.add(guardrail);
  };

  const isTest =
    /\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(relPath) ||
    /(?:^|\/)test\//i.test(relPath) ||
    /(?:^|\/)(?:vitest|playwright)\.config\.[^/]+$/i.test(relPath);
  const isStory =
    /\.stories\.[jt]sx?$/i.test(relPath) || /(?:^|\/)\.storybook\//i.test(relPath);

  // Require typescript.md on TS files and javascript.md on JS files to keep per-edit requirements focused.
  if (/\.[cm]?tsx?$/i.test(relPath)) {
    add('docs/guardrails/shared/typescript.md');
  }
  if (/\.[cm]?jsx?$/i.test(relPath)) {
    add('docs/guardrails/shared/javascript.md');
  }
  if (/\.[jt]sx$/i.test(relPath) && !isTest && !isStory) {
    add('docs/guardrails/frontend/libraries/react.md');
    add('docs/guardrails/frontend/design/accessibility.md');
    add('docs/guardrails/frontend/design/ui-craft.md');
    if (/\bclassName\s*=/.test(content)) {
      add('docs/guardrails/frontend/libraries/tailwind-css.md');
    }
  }
  if (/(?:^|\/)use[A-Z][^/]*\.[jt]sx?$/.test(relPath)) {
    add('docs/guardrails/frontend/libraries/react.md');
  }
  if (isTest) {
    add('docs/guardrails/frontend/engineering/testing.md');
  }
  if (isStory) {
    add('docs/guardrails/frontend/libraries/storybook.md');
  }
  if (/\.css$/i.test(relPath) || /(?:^|\/)tailwind\.config\.[^/]+$/i.test(relPath)) {
    add('docs/guardrails/frontend/libraries/tailwind-css.md');
  }
  if (
    /(?:^|\/)(?:routes|app|pages)\//i.test(relPath) ||
    /(?:^|\/)router\.[^/]+$/i.test(relPath)
  ) {
    add('docs/guardrails/frontend/engineering/architecture.md');
    add('docs/guardrails/frontend/engineering/routing-and-url-state.md');
    add('docs/guardrails/frontend/libraries/react-router.md');
    add('docs/guardrails/frontend/libraries/tanstack-router.md');
  }
  if (/(?:^|\/)schemas\//i.test(relPath) || /(?:^|\/)env\.[jt]s$/i.test(relPath)) {
    add('docs/guardrails/shared/zod.md');
  }
  if (/(?:^|\/)env\.[jt]s$/i.test(relPath)) {
    add('docs/guardrails/frontend/engineering/release-and-deployment.md');
  }
  if (/(?:^|\/)api\//i.test(relPath)) {
    if (packageDeps?.has('axios')) {
      add('docs/guardrails/shared/axios.md');
    }
    add('docs/guardrails/frontend/libraries/rtk-query.md');
  }
  if (/(?:^|\/)queries\//i.test(relPath)) {
    add('docs/guardrails/frontend/libraries/tanstack-query.md');
  }
  if (/(?:^|\/)stores?\//i.test(relPath)) {
    add('docs/guardrails/frontend/libraries/zustand.md');
    add('docs/guardrails/frontend/libraries/redux-toolkit.md');
  }
  if (/(?:^|\/|[A-Za-z0-9_-])Form(?:[A-Z0-9._-][^/]*)?\.[jt]sx$/.test(relPath) || /(?:^|\/)forms\//i.test(relPath)) {
    add('docs/guardrails/frontend/libraries/react-hook-form.md');
  }
  if (/(?:^|\/)errors\//i.test(relPath) || /ErrorBoundary[^/]*\.[jt]sx$/.test(relPath)) {
    add('docs/guardrails/frontend/engineering/error-handling.md');
  }
  if (/(?:^|\/)(?:locales|i18n)\//i.test(relPath)) {
    add('docs/guardrails/frontend/design/i18n.md');
  }
  if (/(?:^|\/)(?:auth|session|oauth|csrf|security)\//i.test(relPath) || /(?:^|\/)middleware\.[jt]s$/i.test(relPath)) {
    add('docs/guardrails/frontend/engineering/security.md');
  }
  if (/(?:^|\/)billing\//i.test(relPath)) {
    add('docs/guardrails/product/payments-and-billing.md');
  }
  if (
    /(?:^|\/)(?:robots\.txt|sitemap\.xml)$/i.test(relPath) ||
    /(?:^|\/)analytics\.[jt]s$/i.test(relPath)
  ) {
    add('docs/guardrails/product/seo-and-analytics.md');
  }
  if (
    /(?:^|\/)index\.html$/i.test(relPath) ||
    /(?:^|\/)vite\.config\.[^/]+$/i.test(relPath) ||
    /(?:^|\/)public\/sw\.js$/i.test(relPath)
  ) {
    add('docs/guardrails/frontend/engineering/performance.md');
    add('docs/guardrails/frontend/engineering/release-and-deployment.md');
  }
  if (
    /(?:^|\/)eslint\.config\.[^/]+$/i.test(relPath) ||
    /(?:^|\/)tsconfig[^/]*\.json$/i.test(relPath)
  ) {
    add('docs/guardrails/frontend/engineering/architecture.md');
    add('docs/guardrails/shared/typescript.md');
  }

  for (const rule of CONTENT_RULES) {
    if (rule.pattern.test(content)) add(rule.guardrail);
  }
}

function isPlanFileName(fileName) {
  return /^(?:implementation[-_])?plan(?:[-_.].*)?\.md$/i.test(fileName) ||
    /[-_]plan\.md$/i.test(fileName);
}

function isPlanTarget(targetAbs, targetRel, args, artifactDir) {
  const baseName = path.basename(targetAbs);
  if (artifactDir) {
    const normArtifact = normalizeForCompare(artifactDir);
    const normTarget = normalizeForCompare(targetAbs);
    if (normTarget.startsWith(`${normArtifact}/`)) {
      return args.ArtifactMetadata?.RequestFeedback === true || isPlanFileName(baseName);
    }
  }
  if (targetRel && !targetRel.startsWith('.agents/') && !targetRel.startsWith('docs/')) {
    return isPlanFileName(baseName);
  }
  return false;
}

function collectPlanRequired(planText, workspaceRoot, activeGuardrails) {
  const required = new Set();
  const isAppRepo = fs.existsSync(path.join(workspaceRoot, 'package.json'));
  if (!isAppRepo) return required;

  // Normalize Windows backslashes so relative paths like src\routes\Home.tsx match uniformly.
  const normalizedPlan = planText.replace(/\\/g, '/');

  // Match relative code/config file paths across Vite, Next.js, and monorepo layouts.
  const pathMatches = normalizedPlan.matchAll(
    /(?:^|[\s`'"(\[])((?:(?:src|app|pages|components|apps|packages|lib|public)\/[^\s`'"()[\]]+\.(?:[cm]?[jt]sx?|css|html|xml|txt)|(?:vite|vitest|playwright|eslint|tailwind)\.config\.[^\s`'"()[\]]+|tsconfig[^\s`'"()[\]]*\.json|index\.html|robots\.txt|sitemap\.xml))/g
  );
  for (const match of pathMatches) {
    const candidate = match[1].replace(/[.,:;]+$/, '');
    const deps = readPackageDepsForPath(workspaceRoot, candidate);
    addRequiredForPath(candidate, planText, activeGuardrails, required, deps);
  }

  for (const rule of CONTENT_RULES) {
    if (rule.pattern.test(planText) && activeGuardrails.has(rule.guardrail)) {
      required.add(rule.guardrail);
    }
  }
  return required;
}

function main() {
  const rawInput = fs.readFileSync(0, 'utf8').trim();
  if (!rawInput) return emit({ decision: 'allow' });

  let payload;
  try {
    payload = JSON.parse(rawInput);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    warn(`failed to parse stdin payload (${detail}); failing open.`);
    return emit({ decision: 'allow' });
  }

  const workspaceRoot =
    payload.workspacePaths?.[0] || payload.cwd || path.resolve(process.cwd(), '..');
  const activeGuardrails = loadActiveGuardrails(workspaceRoot);
  if (activeGuardrails.size === 0) return emit({ decision: 'allow' });

  const args = payload.toolCall?.args ?? {};
  const rawTarget = args.Path ?? args.TargetFile ?? args.AbsolutePath ?? '';
  if (!rawTarget || typeof rawTarget !== 'string') return emit({ decision: 'allow' });

  const targetAbs = path.isAbsolute(rawTarget)
    ? path.resolve(rawTarget)
    : path.resolve(workspaceRoot, rawTarget);
  const targetRel = toWorkspaceRel(targetAbs, workspaceRoot);
  const isPlan = isPlanTarget(targetAbs, targetRel, args, payload.artifactDirectoryPath);

  if (!isPlan) {
    if (!targetRel) return emit({ decision: 'allow' });
    if (
      EXEMPT_ROOT_FILES.has(targetRel) ||
      targetRel.startsWith('.agents/') ||
      targetRel.startsWith('docs/')
    ) {
      return emit({ decision: 'allow' });
    }
  }

  const readPaths = collectReadPaths(payload.transcriptPath, workspaceRoot);
  if (readPaths === null) {
    warn('transcript unavailable; failing open.');
    return emit({ decision: 'allow' });
  }

  const payloadText = extractPayloadText(args);
  const existingText = readExistingTarget(targetAbs);
  const combinedContent = existingText ? `${existingText}\n${payloadText}` : payloadText;

  if (isPlan) {
    const required = collectPlanRequired(combinedContent, workspaceRoot, activeGuardrails);
    const missing = [...required].filter((g) => !readPaths.has(normalizeRelKey(g))).sort();

    if (missing.length > 0) {
      return emit({
        decision: 'deny',
        reason:
          `Guardrail gate: read the applicable guardrail doc(s) before writing/editing this implementation plan:\n` +
          missing.map((m) => `- ${m}`).join('\n') +
          `\nRetry after reading them.`,
      });
    }

    const readAnyGuardrail =
      readPaths.has(normalizeRelKey('docs/guardrails/README.md')) ||
      [...activeGuardrails].some((g) => readPaths.has(normalizeRelKey(g)));
    if (!readAnyGuardrail) {
      return emit({
        decision: 'deny',
        reason:
          'Guardrail gate: read docs/guardrails/README.md (and any applicable active guardrail docs) before writing or editing an implementation plan. Retry after reading them.',
      });
    }
    return emit({ decision: 'allow' });
  }

  const required = new Set();
  const packageDeps = readPackageDepsForPath(workspaceRoot, targetRel);
  addRequiredForPath(targetRel, combinedContent, activeGuardrails, required, packageDeps);
  const missing = [...required].filter((g) => !readPaths.has(normalizeRelKey(g))).sort();

  if (missing.length > 0) {
    return emit({
      decision: 'deny',
      reason:
        `Guardrail gate: read the applicable guardrail doc(s) before editing ${targetRel}:\n` +
        missing.map((m) => `- ${m}`).join('\n') +
        `\nRetry after reading them.`,
    });
  }

  return emit({ decision: 'allow' });
}

try {
  main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  warn(`internal error (${message}); failing open.`);
  emit({ decision: 'allow' });
}
