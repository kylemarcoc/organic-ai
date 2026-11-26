'use strict';

const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { isBuiltin, createRequire } = require('node:module');
const { readdirSync, readFileSync, statSync, watch } = require('node:fs');
const { parseArgs } = require('node:util');

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']);
const PROBE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.d.ts', '.js', '.jsx', '.mjs', '.cjs', '.json'];
const INDEX_FILES = ['index.ts', 'index.tsx', 'index.mts', 'index.cts', 'index.d.ts', 'index.js', 'index.jsx', 'index.mjs', 'index.cjs'];
const JS_EXT_REWRITES = {
  '.js': ['.ts', '.tsx', '.d.ts', '.js', '.jsx'],
  '.jsx': ['.tsx', '.ts', '.jsx', '.js'],
  '.mjs': ['.mts', '.d.mts', '.mjs'],
  '.cjs': ['.cts', '.d.cts', '.cjs'],
};
const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage', '.turbo', '.cache']);

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function describe(file) {
  return toPosix(path.relative(process.cwd(), file) || '.');
}

function fileKey(file) {
  const normalized = path.normalize(file);
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function isInside(directory, file) {
  const relative = path.relative(directory, file);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function isLocal(file) {
  return !path.normalize(file).split(path.sep).includes('node_modules');
}

function summarize(matches, limit) {
  return { matches: matches.slice(0, limit), remaining: Math.max(0, matches.length - limit) };
}

function stripJsonComments(text) {
  let out = '';
  let inString = false;
  let escape = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inString) {
      out += ch;
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      if (i < text.length) out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) {
        if (text[i] === '\n') out += '\n';
        i++;
      }
      i++;
      continue;
    }
    out += ch;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

function readJsonc(filePath) {
  const raw = readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(stripJsonComments(raw));
}

function resolveExtendsPath(fromConfig, spec) {
  const baseDir = path.dirname(fromConfig);
  if (spec.startsWith('.') || path.isAbsolute(spec)) {
    const candidate = path.resolve(baseDir, spec);
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate;
    if (statSync(`${candidate}.json`, { throwIfNoEntry: false })?.isFile()) return `${candidate}.json`;
    const indexConfig = path.join(candidate, 'tsconfig.json');
    if (statSync(indexConfig, { throwIfNoEntry: false })?.isFile()) return indexConfig;
    return null;
  }
  try {
    const req = createRequire(fromConfig);
    return req.resolve(spec);
  } catch {
    try {
      const req = createRequire(fromConfig);
      return req.resolve(`${spec}.json`);
    } catch {
      return null;
    }
  }
}

function expandConfigDir(value, configDir) {
  if (typeof value !== 'string') return value;
  return value.replace(/\$\{configDir\}/g, configDir);
}

function loadTsConfig(configPath, seen = new Set()) {
  const key = fileKey(configPath);
  if (seen.has(key)) return { compilerOptions: {}, include: null, exclude: null, files: null, pathsBasePath: path.dirname(configPath) };
  seen.add(key);

  const configDir = path.dirname(configPath);
  const raw = readJsonc(configPath);

  let merged = {
    compilerOptions: {},
    include: null,
    exclude: null,
    files: null,
    pathsBasePath: configDir,
  };

  if (raw.extends) {
    const parents = Array.isArray(raw.extends) ? raw.extends : [raw.extends];
    for (const parentSpec of parents) {
      const parentPath = resolveExtendsPath(configPath, parentSpec);
      if (!parentPath) continue;
      const parent = loadTsConfig(parentPath, seen);
      merged.compilerOptions = { ...merged.compilerOptions, ...parent.compilerOptions };
      if (parent.compilerOptions.paths) merged.pathsBasePath = parent.pathsBasePath;
      if (parent.include) merged.include = parent.include;
      if (parent.exclude) merged.exclude = parent.exclude;
      if (parent.files) merged.files = parent.files;
    }
  }

  const ownOptions = raw.compilerOptions ?? {};
  const normalizedOwnOptions = { ...ownOptions };
  if (typeof normalizedOwnOptions.baseUrl === 'string') {
    normalizedOwnOptions.baseUrl = path.resolve(configDir, expandConfigDir(normalizedOwnOptions.baseUrl, configDir));
  }
  if (normalizedOwnOptions.paths && typeof normalizedOwnOptions.paths === 'object') {
    const expandedPaths = {};
    for (const [pattern, targets] of Object.entries(normalizedOwnOptions.paths)) {
      if (Array.isArray(targets)) {
        expandedPaths[pattern] = targets.map((t) => expandConfigDir(t, configDir));
      }
    }
    normalizedOwnOptions.paths = expandedPaths;
    merged.pathsBasePath = normalizedOwnOptions.baseUrl || configDir;
  } else if (normalizedOwnOptions.baseUrl && !merged.compilerOptions.paths) {
    merged.pathsBasePath = normalizedOwnOptions.baseUrl;
  }

  merged.compilerOptions = { ...merged.compilerOptions, ...normalizedOwnOptions };
  if (Array.isArray(raw.files)) {
    merged.files = raw.files.map((f) => path.resolve(configDir, expandConfigDir(f, configDir)));
  }
  if (Array.isArray(raw.include)) {
    merged.include = raw.include.map((p) => expandConfigDir(p, configDir));
  }
  if (Array.isArray(raw.exclude)) {
    merged.exclude = raw.exclude.map((p) => expandConfigDir(p, configDir));
  }
  return merged;
}

function globToRegExp(pattern) {
  let normalized = toPosix(pattern).replace(/^\.\//, '');
  if (!normalized.includes('*') && !normalized.includes('?') && !/\.[a-z0-9]+$/i.test(normalized)) {
    normalized = `${normalized.replace(/\/$/, '')}/**/*`;
  }
  let regex = '^';
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === '*') {
      if (normalized[i + 1] === '*') {
        if (normalized[i + 2] === '/') {
          regex += '(?:.*/)?';
          i += 2;
        } else {
          regex += '.*';
          i++;
        }
      } else {
        regex += '[^/]*';
      }
    } else if (ch === '?') {
      regex += '[^/]';
    } else if ('\\^$.|+()[]{}'.includes(ch)) {
      regex += `\\${ch}`;
    } else {
      regex += ch;
    }
  }
  regex += '$';
  return new RegExp(regex, process.platform === 'win32' ? 'i' : '');
}

function collectProjectFiles(rootDir, config, pkgFiles = null) {
  const includeRegexes = config?.include ? config.include.map(globToRegExp) : null;
  const excludeRegexes = (config?.exclude ?? []).map(globToRegExp);
  const files = new Set();

  if (config?.files) {
    for (const file of config.files) {
      if (statSync(file, { throwIfNoEntry: false })?.isFile()) files.add(path.normalize(file));
    }
    if (!config.include) return [...files];
  }

  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        const fullDir = path.join(dir, entry.name);
        const relDir = toPosix(path.relative(rootDir, fullDir));
        if (excludeRegexes.some((rx) => rx.test(relDir) || rx.test(`${relDir}/`))) continue;
        walk(fullDir);
      } else if (entry.isFile()) {
        if (pkgFiles && entry.name === 'package.json') {
          pkgFiles.add(path.normalize(path.join(dir, entry.name)));
          continue;
        }
        const ext = path.extname(entry.name).toLowerCase();
        if (!SOURCE_EXTENSIONS.has(ext) || entry.name.endsWith('.d.ts')) continue;
        const fullFile = path.join(dir, entry.name);
        const relFile = toPosix(path.relative(rootDir, fullFile));
        if (excludeRegexes.some((rx) => rx.test(relFile))) continue;
        if (includeRegexes && !includeRegexes.some((rx) => rx.test(relFile))) continue;
        files.add(path.normalize(fullFile));
      }
    }
  }

  walk(rootDir);
  return [...files];
}

function stripJsCommentsPreserveLines(source) {
  const len = source.length;
  let out = '';
  let i = 0;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // Single or double quoted string
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      out += ch;
      i++;
      while (i < len) {
        const c = source[i];
        out += c;
        if (c === '\\' && i + 1 < len) {
          out += source[i + 1];
          i += 2;
          continue;
        }
        i++;
        if (c === quote) break;
      }
      continue;
    }

    // Template literal (preserve single-line literals for import(`...`), blank multiline literal text)
    if (ch === '`') {
      const start = i;
      i++;
      let hasNewline = false;
      let hasInterp = false;
      while (i < len) {
        const c = source[i];
        if (c === '\\' && i + 1 < len) {
          if (source[i + 1] === '\n') hasNewline = true;
          i += 2;
          continue;
        }
        if (c === '\n') hasNewline = true;
        if (c === '$' && source[i + 1] === '{') {
          hasInterp = true;
          break;
        }
        i++;
        if (c === '`') break;
      }
      if (!hasNewline && !hasInterp) {
        out += source.slice(start, i);
      } else if (!hasInterp) {
        // Multiline plain template literal: blank contents while preserving newlines
        out += '`';
        for (let k = start + 1; k < i - 1; k++) {
          out += source[k] === '\n' ? '\n' : ' ';
        }
        if (i - 1 > start && source[i - 1] === '`') out += '`';
      } else {
        // Template literal with ${...}: preserve opening/expressions, blank literal text chunks
        i = start + 1;
        out += '`';
        while (i < len) {
          const c = source[i];
          if (c === '\\' && i + 1 < len) {
            out += source[i + 1] === '\n' ? ' \n' : '  ';
            i += 2;
            continue;
          }
          if (c === '`') {
            out += '`';
            i++;
            break;
          }
          if (c === '$' && source[i + 1] === '{') {
            out += '${';
            i += 2;
            let braceDepth = 1;
            while (i < len && braceDepth > 0) {
              const ec = source[i];
              if (ec === '{') braceDepth++;
              else if (ec === '}') braceDepth--;
              out += ec;
              i++;
            }
            continue;
          }
          out += c === '\n' ? '\n' : ' ';
          i++;
        }
      }
      continue;
    }

    // Line comment
    if (ch === '/' && next === '/') {
      out += '  ';
      i += 2;
      while (i < len && source[i] !== '\n') {
        out += ' ';
        i++;
      }
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < len) {
        out += '  ';
        i += 2;
      }
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

const IMPORT_PATTERNS = [
  // import ... from 'spec' | export ... from 'spec'
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\bfrom\s*)?(['"`])([^'"`\r\n]+)\1/g,
  // import('spec') | require('spec')
  /(?<![\w$.])\b(?:import|require)\s*\(\s*(['"`])([^'"`\r\n]+)\1\s*[,)]/g,
];

function extractSpecifiers(source) {
  const cleaned = stripJsCommentsPreserveLines(source);
  const lineStarts = [0];
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === '\n') lineStarts.push(i + 1);
  }

  function lineAt(offset) {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lineStarts[mid] <= offset) lo = mid + 1;
      else hi = mid - 1;
    }
    return hi + 1;
  }

  const found = [];
  const seenOffsets = new Set();

  // Pattern 1: static import/export statements (bounded so we don't span across semicolons/statements)
  const staticRe = /(?:^|[;\n])\s*(?:import|export)\s+(?:type\s+)?(?:[^;'"`{}]*|\{[^}]*\}|\*\s+as\s+[\w$]+|[\w$]+\s*,\s*(?:\{[^}]*\}|\*\s+as\s+[\w$]+))?\s*(?:\bfrom\s+)?(['"])([^'"\r\n]+)\1/gm;
  let match;
  while ((match = staticRe.exec(cleaned)) !== null) {
    const specOffset = match.index + match[0].lastIndexOf(match[1]);
    if (!seenOffsets.has(specOffset)) {
      seenOffsets.add(specOffset);
      found.push({ specifier: match[2], line: lineAt(specOffset), offset: specOffset });
    }
  }

  // Pattern 2: dynamic import(...) and require(...)
  const callRe = IMPORT_PATTERNS[1];
  callRe.lastIndex = 0;
  while ((match = callRe.exec(cleaned)) !== null) {
    // Skip template literals containing interpolation
    if (match[1] === '`' && match[2].includes('${')) continue;
    const specOffset = match.index + match[0].indexOf(match[1]);
    if (!seenOffsets.has(specOffset)) {
      seenOffsets.add(specOffset);
      found.push({ specifier: match[2], line: lineAt(specOffset), offset: specOffset });
    }
  }

  found.sort((a, b) => a.offset - b.offset);
  return found.map(({ specifier, line }) => ({ specifier, line }));
}

function createResolver(rootDir, config) {
  const dirCache = new Map();
  const pkgCache = new Map();
  const options = config?.compilerOptions ?? {};
  const isNodeNext = /^(?:node16|nodenext)$/i.test(options.moduleResolution ?? '');
  const pathsBasePath = config?.pathsBasePath ?? rootDir;
  const baseUrl = options.baseUrl ?? null;

  const pathRules = [];
  if (options.paths && typeof options.paths === 'object') {
    for (const [pattern, targets] of Object.entries(options.paths)) {
      if (!Array.isArray(targets)) continue;
      const starIndex = pattern.indexOf('*');
      pathRules.push({
        pattern,
        hasStar: starIndex !== -1,
        prefix: starIndex === -1 ? pattern : pattern.slice(0, starIndex),
        suffix: starIndex === -1 ? '' : pattern.slice(starIndex + 1),
        targets,
      });
    }
    pathRules.sort((a, b) => (a.hasStar === b.hasStar ? b.prefix.length - a.prefix.length : a.hasStar ? 1 : -1));
  }

  function getDirEntries(dir) {
    const key = fileKey(dir);
    if (dirCache.has(key)) return dirCache.get(key);
    let map = null;
    try {
      const entries = readdirSync(dir, { withFileTypes: true });
      map = new Map();
      for (const entry of entries) {
        const entryKey = process.platform === 'win32' ? entry.name.toLowerCase() : entry.name;
        map.set(entryKey, { name: entry.name, isDir: entry.isDirectory(), isFile: entry.isFile() || entry.isSymbolicLink() });
      }
    } catch {
      map = null;
    }
    dirCache.set(key, map);
    return map;
  }

  function findExistingFile(candidate) {
    const dir = path.dirname(candidate);
    const base = path.basename(candidate);
    const entries = getDirEntries(dir);
    if (!entries) return null;
    const entry = entries.get(process.platform === 'win32' ? base.toLowerCase() : base);
    if (entry && !entry.isDir) return path.join(dir, entry.name);
    return null;
  }

  function isExistingDir(candidate) {
    const dir = path.dirname(candidate);
    const base = path.basename(candidate);
    const entries = getDirEntries(dir);
    if (!entries) return false;
    const entry = entries.get(process.platform === 'win32' ? base.toLowerCase() : base);
    return Boolean(entry?.isDir);
  }

  function probePath(basePath, allowExtensionless) {
    const ext = path.extname(basePath).toLowerCase();

    // 1. TypeScript ESM extension rewrite (.js -> .ts/.tsx/.d.ts/.js)
    if (JS_EXT_REWRITES[ext]) {
      const stem = basePath.slice(0, -ext.length);
      for (const candidateExt of JS_EXT_REWRITES[ext]) {
        const hit = findExistingFile(stem + candidateExt);
        if (hit) return hit;
      }
    }

    // 2. Exact file match
    const exact = findExistingFile(basePath);
    if (exact) return exact;

    if (!allowExtensionless) return null;

    // 3. Extensionless file probing
    for (const candidateExt of PROBE_EXTENSIONS) {
      const hit = findExistingFile(basePath + candidateExt);
      if (hit) return hit;
    }

    // 4. Directory index probing
    if (isExistingDir(basePath)) {
      for (const indexFile of INDEX_FILES) {
        const hit = findExistingFile(path.join(basePath, indexFile));
        if (hit) return hit;
      }
    }

    return null;
  }

  function getNearestPackage(startDir) {
    let dir = startDir;
    const visited = [];
    while (true) {
      const key = fileKey(dir);
      if (pkgCache.has(key)) {
        const cached = pkgCache.get(key);
        for (const v of visited) pkgCache.set(v, cached);
        return cached;
      }
      visited.push(key);
      const pkgPath = findExistingFile(path.join(dir, 'package.json'));
      if (pkgPath) {
        let data = null;
        try {
          data = JSON.parse(readFileSync(pkgPath, 'utf8'));
        } catch {
          data = null;
        }
        const result = { dir, data };
        for (const v of visited) pkgCache.set(v, result);
        return result;
      }
      const parent = path.dirname(dir);
      if (parent === dir) {
        for (const v of visited) pkgCache.set(v, null);
        return null;
      }
      dir = parent;
    }
  }

  function resolveSubpathTarget(target) {
    if (typeof target === 'string') return target;
    if (target && typeof target === 'object') {
      for (const cond of ['types', 'import', 'default', 'require', 'node', 'browser']) {
        if (target[cond]) {
          const nested = resolveSubpathTarget(target[cond]);
          if (nested) return nested;
        }
      }
    }
    return null;
  }

  function resolveHashImport(fromFile, specifier) {
    const pkg = getNearestPackage(path.dirname(fromFile));
    const imports = pkg?.data?.imports;
    if (!imports || typeof imports !== 'object') return null;

    if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
      const target = resolveSubpathTarget(imports[specifier]);
      if (target) return probePath(path.resolve(pkg.dir, target), true);
    }

    for (const [pattern, rawTarget] of Object.entries(imports)) {
      const star = pattern.indexOf('*');
      if (star === -1) continue;
      const prefix = pattern.slice(0, star);
      const suffix = pattern.slice(star + 1);
      if (specifier.startsWith(prefix) && specifier.endsWith(suffix) && specifier.length >= prefix.length + suffix.length) {
        const matched = specifier.slice(prefix.length, specifier.length - suffix.length);
        const target = resolveSubpathTarget(rawTarget);
        if (target) {
          const resolved = target.replace(/\*/g, matched);
          const hit = probePath(path.resolve(pkg.dir, resolved), true);
          if (hit) return hit;
        }
      }
    }
    return null;
  }

  function isExternalPackage(fromFile, specifier) {
    if (isBuiltin(specifier)) return true;
    const pkgName = specifier.startsWith('@')
      ? specifier.split('/').slice(0, 2).join('/')
      : specifier.split('/')[0];

    // Check nearest package.json dependencies
    const pkg = getNearestPackage(path.dirname(fromFile));
    if (pkg?.data) {
      for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
        if (pkg.data[field] && Object.prototype.hasOwnProperty.call(pkg.data[field], pkgName)) {
          return true;
        }
      }
    }

    // Check node_modules walking up
    let dir = path.dirname(fromFile);
    while (true) {
      const nmPath = path.join(dir, 'node_modules', pkgName);
      if (isExistingDir(nmPath) || findExistingFile(nmPath)) return true;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    return false;
  }

  function resolve(fromFile, specifier) {
    // 1. Relative imports
    if (specifier.startsWith('./') || specifier.startsWith('../') || specifier === '.' || specifier === '..') {
      const candidate = path.resolve(path.dirname(fromFile), specifier);
      const target = probePath(candidate, !isNodeNext);
      return target ? { kind: 'local', target } : { kind: 'unresolved', target: null };
    }

    // 2. Package #imports
    if (specifier.startsWith('#')) {
      const target = resolveHashImport(fromFile, specifier);
      return target ? { kind: 'local', target } : { kind: 'unresolved', target: null };
    }

    // 3. tsconfig paths
    for (const rule of pathRules) {
      let matched = null;
      if (!rule.hasStar) {
        if (specifier === rule.pattern) matched = '';
      } else if (
        specifier.startsWith(rule.prefix) &&
        specifier.endsWith(rule.suffix) &&
        specifier.length >= rule.prefix.length + rule.suffix.length
      ) {
        matched = specifier.slice(rule.prefix.length, specifier.length - rule.suffix.length);
      }
      if (matched !== null) {
        for (const rawTarget of rule.targets) {
          const substituted = rule.hasStar ? rawTarget.replace(/\*/g, matched) : rawTarget;
          const candidate = path.resolve(pathsBasePath, substituted);
          const target = probePath(candidate, true);
          if (target) return { kind: isLocal(target) ? 'local' : 'external', target };
        }
        return { kind: 'unresolved', target: null };
      }
    }

    // 4. tsconfig baseUrl
    if (baseUrl) {
      const candidate = path.resolve(baseUrl, specifier);
      const target = probePath(candidate, true);
      if (target) return { kind: isLocal(target) ? 'local' : 'external', target };
    }

    // 5. External bare package
    if (isExternalPackage(fromFile, specifier)) {
      return { kind: 'external', target: null };
    }

    return { kind: 'unresolved', target: null };
  }

  return {
    resolve,
    probePath,
    pathRules,
    pathsBasePath,
    getNearestPackage,
    clearCache: () => { dirCache.clear(); pkgCache.clear(); },
  };
}

function resolveProjectContext(projectArg) {
  const resolved = path.resolve(projectArg);
  const stat = statSync(resolved, { throwIfNoEntry: false });
  if (!stat) {
    throw new Error(`Project config or directory does not exist: ${describe(resolved)}`);
  }

  if (stat.isFile()) {
    const config = loadTsConfig(resolved);
    return {
      projectLabel: describe(resolved),
      rootDir: path.dirname(resolved),
      configPath: resolved,
      config,
    };
  }

  if (stat.isDirectory()) {
    for (const name of ['tsconfig.json', 'jsconfig.json']) {
      const candidate = path.join(resolved, name);
      if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
        const config = loadTsConfig(candidate);
        return {
          projectLabel: describe(candidate),
          rootDir: resolved,
          configPath: candidate,
          config,
        };
      }
    }
    return {
      projectLabel: describe(resolved),
      rootDir: resolved,
      configPath: null,
      config: null,
    };
  }

  throw new Error(`Invalid project path: ${describe(resolved)}`);
}

function createParseCache(useStatCache = false) {
  const cache = new Map();
  return function getSpecifiers(file, preloadedSource) {
    const key = fileKey(file);
    if (!useStatCache) {
      if (cache.has(key)) return cache.get(key);
      let source = preloadedSource;
      if (source === undefined) {
        try {
          source = readFileSync(file, 'utf8');
        } catch {
          return [];
        }
      }
      const specifiers = extractSpecifiers(source);
      cache.set(key, specifiers);
      return specifiers;
    }
    const st = statSync(file, { throwIfNoEntry: false });
    if (!st) return [];
    const cached = cache.get(key);
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
      return cached.specifiers;
    }
    const source = preloadedSource !== undefined ? preloadedSource : readFileSync(file, 'utf8');
    const specifiers = extractSpecifiers(source);
    cache.set(key, { mtimeMs: st.mtimeMs, size: st.size, specifiers });
    return specifiers;
  };
}

const RG_BASE_ARGS = [
  '--no-ignore',
  '--hidden',
  '--no-messages',
  '-g', '*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}',
  '-g', '!*.d.ts',
  ...[...IGNORED_DIRS].flatMap((d) => ['-g', `!${d}/**`]),
];
const RG_CASE_INSENSITIVE = process.platform === 'win32' || process.platform === 'darwin';
const RG_INDEX_DOT_NEEDLES = [
  ".'", '."', '.`',
  "'./'", '"./"', '`./`',
  "..'", '.."', '..`',
  "../'", '../"', '../`',
];
const RG_IMPORT_PATTERNS = [
  "\\bfrom\\s*['\"][^'\"\\r\\n]+['\"]",
  "\\bimport\\s*['\"][^'\"\\r\\n]+['\"]",
  "\\b(?:import|require)\\s*\\(\\s*['\"`][^'\"`\\r\\n]+['\"`]",
  "\\b(?:import|require)\\s*\\(\\s*(?:/\\*|$)|\\b(?:from|import)\\s*(?:/\\*|$)",
];
const RG_BLOCK_DELIM_PATTERN = '/\\*|\\*/';
const RG_ODD_BACKTICK_PATTERN = '^(?:[^`\\\\]|\\\\.)*`(?:(?:[^`\\\\]|\\\\.)*`(?:[^`\\\\]|\\\\.)*`)*(?:[^`\\\\]|\\\\.)*$';
const GIT_GREP_PATHSPECS = [
  '*.ts', '*.tsx', '*.mts', '*.cts', '*.js', '*.jsx', '*.mjs', '*.cjs',
  ':!*.d.ts',
  ...[...IGNORED_DIRS].flatMap((d) => [`:!${d}/**`, `:(glob,exclude)**/${d}/**`]),
];

let resolvedRgBin;
let resolvedGitBin;
function getRgCandidates(engineMode = 'auto') {
  if (engineMode === 'node') return null;
  if (resolvedRgBin !== undefined) {
    if (!resolvedRgBin && engineMode === 'rg') {
      throw new Error('ripgrep (rg) was not found on PATH. Install rg or pass --engine node.');
    }
    return resolvedRgBin ? [resolvedRgBin] : null;
  }
  const candidates = ['rg'];
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    candidates.push(path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'rg.exe'));
  }
  return candidates;
}

function runRipgrep(engineMode, args, cwd) {
  const candidates = getRgCandidates(engineMode);
  if (!candidates) return null;
  const strict = engineMode === 'rg';

  for (const bin of candidates) {
    try {
      const stdout = execFileSync(bin, args, {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: 128 * 1024 * 1024,
      });
      resolvedRgBin = bin;
      return stdout;
    } catch (err) {
      if (err && err.status === 1 && typeof err.stdout === 'string') {
        resolvedRgBin = bin;
        return err.stdout;
      }
      if (err && err.code === 'ENOENT') {
        continue;
      }
      if (strict) throw err;
      return null;
    }
  }

  resolvedRgBin = null;
  if (strict) {
    throw new Error('ripgrep (rg) was not found on PATH. Install rg or pass --engine node.');
  }
  return null;
}

function collectSubpathTargets(target, out = []) {
  if (typeof target === 'string') {
    out.push(target);
  } else if (Array.isArray(target)) {
    for (const item of target) collectSubpathTargets(item, out);
  } else if (target && typeof target === 'object') {
    for (const value of Object.values(target)) collectSubpathTargets(value, out);
  }
  return out;
}

function wildcardTargetNeedsAliasNeedle(rawTarget) {
  const star = rawTarget.indexOf('*');
  if (star === -1) return true;
  const before = rawTarget.slice(0, star);
  const after = rawTarget.slice(star + 1);
  // If `*` sits right after a slash (or at start) and suffix is empty or a simple file extension,
  // any matching specifier already contains the seed's filename stem (or parent folder for index.*).
  const cleanBefore = !before || before.endsWith('/') || before.endsWith('\\');
  const cleanAfter = !after || /^(?:\.d)?\.[cm]?[jt]sx?$|\.json$/i.test(after);
  return !(cleanBefore && cleanAfter);
}

function computeSeedNeedles(context, seed, resolver, pkgFiles) {
  const seedKey = fileKey(seed);
  const needles = new Set();
  const base = path.basename(seed);
  const stem = base.replace(/(?:\.d)?\.[cm]?[jt]sx?$|\.json$/i, '');

  if (stem.toLowerCase() === 'index') {
    const parentName = path.basename(path.dirname(seed));
    if (parentName) needles.add(parentName);
    needles.add('index');
    for (const dotNeedle of RG_INDEX_DOT_NEEDLES) needles.add(dotNeedle);
  } else if (stem) {
    needles.add(stem);
  } else {
    return null;
  }

  // 1. Check tsconfig paths rules that could map to seed without containing stem/parentName
  for (const rule of resolver.pathRules) {
    if (!rule.hasStar) {
      for (const rawTarget of rule.targets) {
        const hit = resolver.probePath(path.resolve(resolver.pathsBasePath, rawTarget), true);
        if (hit && fileKey(hit) === seedKey) {
          needles.add(rule.pattern);
          break;
        }
      }
      continue;
    }

    for (const rawTarget of rule.targets) {
      if (!wildcardTargetNeedsAliasNeedle(rawTarget)) continue;
      if (rule.prefix) {
        needles.add(rule.prefix);
      } else if (rule.suffix) {
        needles.add(rule.suffix);
      } else {
        // Non-invertible bare "*" rewrite rule -> fall back safely to full scan
        return null;
      }
    }
  }

  // 2. Check package.json #imports across project packages + nearest ancestor packages
  const pkgPaths = new Set(pkgFiles);
  for (const startDir of [context.rootDir, path.dirname(seed)]) {
    const nearest = resolver.getNearestPackage(startDir);
    if (nearest?.dir) pkgPaths.add(path.normalize(path.join(nearest.dir, 'package.json')));
  }

  for (const pkgPath of pkgPaths) {
    let data;
    try {
      data = JSON.parse(readFileSync(pkgPath, 'utf8'));
    } catch {
      continue;
    }
    const imports = data?.imports;
    if (!imports || typeof imports !== 'object') continue;
    const pkgDir = path.dirname(pkgPath);

    for (const [pattern, rawTarget] of Object.entries(imports)) {
      const targets = collectSubpathTargets(rawTarget);
      const star = pattern.indexOf('*');
      if (star === -1) {
        for (const t of targets) {
          const hit = resolver.probePath(path.resolve(pkgDir, t), true);
          if (hit && fileKey(hit) === seedKey) {
            needles.add(pattern);
            break;
          }
        }
      } else {
        for (const t of targets) {
          if (wildcardTargetNeedsAliasNeedle(t)) {
            const prefix = pattern.slice(0, star);
            if (prefix) needles.add(prefix);
            else return null;
            break;
          }
        }
      }
    }
  }

  return [...needles];
}

function filterPrefilterOutput(searchRoot, candidates, out) {
  const candidateByKey = new Map();
  const outsideSearchRoot = [];
  for (const file of candidates) {
    if (isInside(searchRoot, file)) {
      candidateByKey.set(fileKey(file), file);
    } else {
      outsideSearchRoot.push(file);
    }
  }

  const matched = [...outsideSearchRoot];
  const seen = new Set(outsideSearchRoot.map(fileKey));
  if (out) {
    for (const rawLine of out.split(/\r?\n/)) {
      if (!rawLine) continue;
      const abs = path.normalize(path.resolve(searchRoot, rawLine));
      const key = fileKey(abs);
      const canonical = candidateByKey.get(key);
      if (canonical && !seen.has(key)) {
        seen.add(key);
        matched.push(canonical);
      }
    }
  }
  matched.sort();
  return matched;
}

function rgPrefilterCandidates(engineMode, searchRoot, candidates, needles) {
  const args = ['--files-with-matches', '--fixed-strings', ...RG_BASE_ARGS];
  if (RG_CASE_INSENSITIVE) args.push('--ignore-case');
  for (const needle of needles) args.push('-e', needle);
  args.push('--', '.');

  const out = runRipgrep(engineMode, args, searchRoot);
  if (out === null) return null;
  return filterPrefilterOutput(searchRoot, candidates, out);
}

function runGitGrep(args, cwd) {
  if (resolvedGitBin === null) return null;
  try {
    const stdout = execFileSync('git', ['-c', 'core.quotePath=false', 'grep', '--no-index', ...args], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 128 * 1024 * 1024,
    });
    resolvedGitBin = 'git';
    return stdout;
  } catch (err) {
    if (err && err.status === 1 && typeof err.stdout === 'string') {
      resolvedGitBin = 'git';
      return err.stdout;
    }
    if (err && err.code === 'ENOENT') {
      resolvedGitBin = null;
    }
    return null;
  }
}

function gitGrepPrefilterCandidates(searchRoot, candidates, needles) {
  const args = ['-l', '-F', '-I'];
  if (RG_CASE_INSENSITIVE) args.push('-i');
  for (const needle of needles) args.push('-e', needle);
  args.push('--', ...GIT_GREP_PATHSPECS);

  const out = runGitGrep(args, searchRoot);
  if (out === null) return null;
  return filterPrefilterOutput(searchRoot, candidates, out);
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function nodePrefilterCandidates(candidates, needles) {
  const rx = new RegExp(needles.map(escapeRegExp).join('|'), RG_CASE_INSENSITIVE ? 'i' : '');
  const matched = [];
  const sources = new Map();
  for (const file of candidates) {
    let source;
    try {
      source = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    if (rx.test(source)) {
      matched.push(file);
      sources.set(fileKey(file), source);
    }
  }
  return { matched, sources };
}

const FAST_LINE_SUSPICIOUS_RE = /\/\*|\*\/|^\s*\*/;
const FAST_LINE_MULTILINE_SPLIT_RE = /\b(?:import|require)\s*\(\s*$|\b(?:from|import)\s*$/;
const FAST_LINE_STATIC_RE = /\b(?:from|import)\s*(['"])([^'"\r\n]+)\1/g;
const FAST_LINE_CALL_RE = /(?<![\w$.])\b(?:import|require)\s*\(\s*(['"`])([^'"`\r\n]+)\1\s*[,)]/g;

function extractLineSpecifiersFast(lineText, lineNumber) {
  const trimmed = lineText.trimStart();
  if (trimmed.startsWith('//')) return { needsExact: false, specifiers: [] };
  if (FAST_LINE_SUSPICIOUS_RE.test(lineText) || FAST_LINE_MULTILINE_SPLIT_RE.test(lineText)) {
    return { needsExact: true, specifiers: [] };
  }
  // Inline trailing comment on an import line -> defer to exact comment-aware parser
  if (lineText.includes('//')) {
    return { needsExact: true, specifiers: [] };
  }

  const found = [];
  const seenOffsets = new Set();

  FAST_LINE_STATIC_RE.lastIndex = 0;
  let match;
  while ((match = FAST_LINE_STATIC_RE.exec(lineText)) !== null) {
    // If any quote precedes the keyword on this line, this may be inside a string literal
    const before = lineText.slice(0, match.index);
    if (/['"`]/.test(before)) return { needsExact: true, specifiers: [] };
    const specOffset = match.index + match[0].indexOf(match[1]);
    if (!seenOffsets.has(specOffset)) {
      seenOffsets.add(specOffset);
      found.push({ specifier: match[2], line: lineNumber, offset: specOffset });
    }
  }

  FAST_LINE_CALL_RE.lastIndex = 0;
  while ((match = FAST_LINE_CALL_RE.exec(lineText)) !== null) {
    if (match[1] === '`' && match[2].includes('${')) continue;
    const before = lineText.slice(0, match.index);
    if (/['"`]/.test(before)) return { needsExact: true, specifiers: [] };
    const specOffset = match.index + match[0].indexOf(match[1]);
    if (!seenOffsets.has(specOffset)) {
      seenOffsets.add(specOffset);
      found.push({ specifier: match[2], line: lineNumber, offset: specOffset });
    }
  }

  found.sort((a, b) => a.offset - b.offset);
  return {
    needsExact: false,
    specifiers: found.map(({ specifier, line }) => ({ specifier, line })),
  };
}

const STATE_IN_BLOCK = 1;
const STATE_SEEN_MULTILINE_TEMPLATE = 2;

function updateMultilineState(lineText, state) {
  let inBlock = Boolean(state & STATE_IN_BLOCK);
  let seenMultilineTemplate = Boolean(state & STATE_SEEN_MULTILINE_TEMPLATE);
  const len = lineText.length;
  let i = 0;

  while (i < len) {
    if (inBlock) {
      const closeIdx = lineText.indexOf('*/', i);
      if (closeIdx === -1) break;
      inBlock = false;
      i = closeIdx + 2;
      continue;
    }
    const ch = lineText[i];
    const next = lineText[i + 1];
    if (ch === '/' && next === '/') break;
    if (ch === '/' && next === '*') {
      inBlock = true;
      i += 2;
      continue;
    }
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      i++;
      while (i < len) {
        if (lineText[i] === '\\') {
          i += 2;
          continue;
        }
        if (lineText[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '`') {
      i++;
      let closed = false;
      while (i < len) {
        if (lineText[i] === '\\') {
          i += 2;
          continue;
        }
        if (lineText[i] === '`') {
          i++;
          closed = true;
          break;
        }
        if (lineText[i] === '$' && lineText[i + 1] === '{') {
          i += 2;
          let braceDepth = 1;
          while (i < len && braceDepth > 0) {
            const ec = lineText[i];
            if (ec === '\'' || ec === '"') {
              const q = ec;
              i++;
              while (i < len) {
                if (lineText[i] === '\\') {
                  i += 2;
                  continue;
                }
                if (lineText[i] === q) {
                  i++;
                  break;
                }
                i++;
              }
              continue;
            }
            if (ec === '`') {
              i++;
              while (i < len) {
                if (lineText[i] === '\\') {
                  i += 2;
                  continue;
                }
                if (lineText[i] === '`') {
                  i++;
                  break;
                }
                i++;
              }
              continue;
            }
            if (ec === '{') braceDepth++;
            else if (ec === '}') braceDepth--;
            i++;
          }
          if (braceDepth > 0) break;
          continue;
        }
        i++;
      }
      if (!closed) {
        seenMultilineTemplate = true;
        break;
      }
      continue;
    }
    i++;
  }

  return (inBlock ? STATE_IN_BLOCK : 0) | (seenMultilineTemplate ? STATE_SEEN_MULTILINE_TEMPLATE : 0);
}

function rgExtractProjectSpecifiers(engineMode, searchRoot, files, getExactSpecifiers, checkMultiline) {
  const fileByKey = new Map();
  const outsideSearchRoot = [];
  for (const file of files) {
    const key = fileKey(file);
    fileByKey.set(key, file);
    if (!isInside(searchRoot, file)) outsideSearchRoot.push(file);
  }

  const args = ['-n', '--no-heading', '--with-filename', ...RG_BASE_ARGS];
  for (const pat of RG_IMPORT_PATTERNS) args.push('-e', pat);
  if (checkMultiline) {
    args.push('-e', RG_BLOCK_DELIM_PATTERN, '-e', RG_ODD_BACKTICK_PATTERN);
  }
  args.push('--', '.');

  const out = runRipgrep(engineMode, args, searchRoot);
  if (out === null) return null;

  const specifiersByKey = new Map();
  const needsExactKeys = new Set(outsideSearchRoot.map(fileKey));
  const multilineStateByKey = checkMultiline ? new Map() : null;

  if (out) {
    for (const rawLine of out.split(/\r?\n/)) {
      if (!rawLine) continue;
      const firstColon = rawLine.indexOf(':');
      if (firstColon === -1) continue;
      const secondColon = rawLine.indexOf(':', firstColon + 1);
      if (secondColon === -1) continue;
      const relPath = rawLine.slice(0, firstColon);
      const lineNum = Number(rawLine.slice(firstColon + 1, secondColon));
      if (!Number.isSafeInteger(lineNum)) continue;

      const abs = path.normalize(path.resolve(searchRoot, relPath));
      const key = fileKey(abs);
      if (!fileByKey.has(key) || needsExactKeys.has(key)) continue;

      const lineText = rawLine.slice(secondColon + 1);
      if (checkMultiline) {
        const prevState = multilineStateByKey.get(key) ?? 0;
        const hasDelim = lineText.includes('/*') || lineText.includes('*/') || lineText.includes('`');
        if (prevState !== 0) {
          // If an import-like token appears inside an open block comment or after a multiline template literal, parse file exactly
          if (/\b(?:from|import|require)\b/.test(lineText)) {
            needsExactKeys.add(key);
            specifiersByKey.delete(key);
            continue;
          }
          if (hasDelim) {
            multilineStateByKey.set(key, updateMultilineState(lineText, prevState));
          }
          continue;
        }
        if (hasDelim) {
          const nextState = updateMultilineState(lineText, 0);
          multilineStateByKey.set(key, nextState);
          if (/\b(?:from|import|require)\b/.test(lineText)) {
            needsExactKeys.add(key);
            specifiersByKey.delete(key);
          }
          continue;
        }
      }

      const parsed = extractLineSpecifiersFast(lineText, lineNum);
      if (parsed.needsExact) {
        needsExactKeys.add(key);
        specifiersByKey.delete(key);
        continue;
      }
      if (parsed.specifiers.length) {
        let list = specifiersByKey.get(key);
        if (!list) {
          list = [];
          specifiersByKey.set(key, list);
        }
        for (const s of parsed.specifiers) list.push(s);
      }
    }
  }

  for (const key of needsExactKeys) {
    const file = fileByKey.get(key);
    if (file) specifiersByKey.set(key, getExactSpecifiers(file));
  }

  return specifiersByKey;
}

function buildGraph(files, resolver, getSpecifiers) {
  const outgoing = new Map(); // fileKey -> [{ target, targetKey, line, specifier }]
  const incoming = new Map(); // fileKey -> [{ file, fileKey, line, specifier }]
  const unresolved = new Map(); // fileKey -> [{ line, specifier }]
  const fileByKey = new Map();

  for (const file of files) {
    fileByKey.set(fileKey(file), file);
  }

  function scanFileEdges(file, specs) {
    const fromKey = fileKey(file);
    const outList = [];
    const unresList = [];
    const seenOut = new Set();
    const seenUnres = new Set();

    for (const { specifier, line } of specs) {
      const res = resolver.resolve(file, specifier);
      if (res.kind === 'local' && res.target) {
        const toKey = fileKey(res.target);
        if (!fileByKey.has(toKey)) fileByKey.set(toKey, res.target);
        if (!seenOut.has(toKey)) {
          seenOut.add(toKey);
          outList.push({ target: res.target, targetKey: toKey, line, specifier });
          let inList = incoming.get(toKey);
          if (!inList) {
            inList = [];
            incoming.set(toKey, inList);
          }
          inList.push({ file, fileKey: fromKey, line, specifier });
        }
      } else if (res.kind === 'unresolved') {
        if (!seenUnres.has(specifier)) {
          seenUnres.add(specifier);
          unresList.push({ line, specifier });
        }
      }
    }

    outgoing.set(fromKey, outList);
    if (unresList.length) unresolved.set(fromKey, unresList);
    else unresolved.delete(fromKey);
    return outList;
  }

  for (const file of files) {
    scanFileEdges(file, getSpecifiers(file));
  }

  return { outgoing, incoming, unresolved, fileByKey };
}

function traceFile(context, seed, importerDirectory, limit, depth, getSpecifiers, engineMode) {
  const pkgFiles = new Set();
  const projectFiles = collectProjectFiles(context.rootDir, context.config, pkgFiles);
  const seedKey = fileKey(seed);

  if (context.configPath && !projectFiles.some((file) => fileKey(file) === seedKey)) {
    throw new Error(`${describe(seed)} is outside this config. Choose the config that includes the seed.`);
  }
  if (!statSync(seed, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Seed file does not exist: ${describe(seed)}`);
  }
  if (importerDirectory && !statSync(importerDirectory, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Importer directory does not exist: ${describe(importerDirectory)}`);
  }

  const candidates = projectFiles.filter((file) => (
    fileKey(file) !== seedKey && isLocal(file) &&
    (!importerDirectory || isInside(importerDirectory, file))
  )).sort();

  const resolver = createResolver(context.rootDir, context.config);
  let graph;
  let usedFastRgExtract = false;

  if (depth === 1 && candidates.length > 0) {
    const needles = computeSeedNeedles(context, seed, resolver, pkgFiles);
    let prefiltered = null;
    let preloaded = null;
    if (needles) {
      const searchRoot = importerDirectory || context.rootDir;
      if (engineMode !== 'node') {
        prefiltered = rgPrefilterCandidates(engineMode, searchRoot, candidates, needles);
        if (prefiltered === null && engineMode === 'auto') {
          prefiltered = gitGrepPrefilterCandidates(searchRoot, candidates, needles);
        }
      }
      if (prefiltered === null) {
        const nodeFiltered = nodePrefilterCandidates(candidates, needles);
        prefiltered = nodeFiltered.matched;
        preloaded = nodeFiltered.sources;
      }
    }
    const filesToScan = prefiltered ? [seed, ...prefiltered] : [seed, ...candidates];
    const specProvider = preloaded
      ? (file) => getSpecifiers(file, preloaded.get(fileKey(file)))
      : getSpecifiers;
    graph = buildGraph(filesToScan, resolver, specProvider);
  } else if (engineMode !== 'node' && depth > 1 && candidates.length > 0) {
    const searchRoot = importerDirectory || context.rootDir;
    const rgMap = rgExtractProjectSpecifiers(engineMode, searchRoot, candidates, getSpecifiers, false);
    if (rgMap) {
      usedFastRgExtract = true;
      // Always exact-parse the seed itself so its direct imports & unresolvedImports are 100% exact
      rgMap.set(seedKey, getSpecifiers(seed));
      const filesToScan = [seed, ...candidates];
      graph = buildGraph(filesToScan, resolver, (file) => rgMap.get(fileKey(file)) ?? []);
    } else {
      graph = buildGraph([seed, ...candidates], resolver, getSpecifiers);
    }
  } else {
    graph = buildGraph([seed, ...candidates], resolver, getSpecifiers);
  }

  // Lazy exact verifier for multi-hop rg-extracted graphs: verifies only the small set of
  // touched files (typically 5-50) with the exact comment-aware parser so block comments or
  // multiline template literals never leak into results.
  const exactVerified = new Set([seedKey]);
  function getVerifiedOutgoing(file) {
    const key = fileKey(file);
    if (!usedFastRgExtract || exactVerified.has(key)) {
      return graph.outgoing.get(key) ?? [];
    }
    exactVerified.add(key);
    const outList = [];
    const seenOut = new Set();
    for (const { specifier, line } of getSpecifiers(file)) {
      const res = resolver.resolve(file, specifier);
      if (res.kind === 'local' && res.target) {
        const toKey = fileKey(res.target);
        if (!seenOut.has(toKey)) {
          seenOut.add(toKey);
          outList.push({ target: res.target, targetKey: toKey, line, specifier });
        }
      }
    }
    graph.outgoing.set(key, outList);
    return outList;
  }

  function verifyIncomingEdge(edge, targetKey) {
    if (!usedFastRgExtract) return edge;
    const out = getVerifiedOutgoing(edge.file);
    const exact = out.find((e) => e.targetKey === targetKey);
    if (!exact) return null;
    return { file: edge.file, fileKey: edge.fileKey, line: exact.line, specifier: exact.specifier };
  }

  const directImports = (graph.outgoing.get(seedKey) ?? []).map(({ target, line, specifier }) => ({
    file: describe(target),
    line,
    specifier,
  }));

  const rawDirectImporters = (graph.incoming.get(seedKey) ?? [])
    .sort((a, b) => a.file.localeCompare(b.file));
  const verifiedDirectImporters = [];
  for (const edge of rawDirectImporters) {
    const verified = verifyIncomingEdge(edge, seedKey);
    if (verified) verifiedDirectImporters.push(verified);
  }
  const directImporters = verifiedDirectImporters.map(({ file, line, specifier }) => ({
    file: describe(file),
    line,
    specifier,
  }));
  const unresolvedImports = graph.unresolved.get(seedKey) ?? [];

  const result = {
    seed: describe(seed),
    project: context.projectLabel,
    importerDirectory: importerDirectory ? describe(importerDirectory) : null,
    importerFilesScanned: candidates.length,
    imports: summarize(directImports, limit),
    importers: summarize(directImporters, limit),
    unresolvedImports: summarize(unresolvedImports, limit),
  };

  if (depth > 1) {
    result.depth = depth;

    // BFS transitive imports (hops 2..depth)
    const visitedOut = new Set([seedKey]);
    const frontierOut = [];
    for (const edge of graph.outgoing.get(seedKey) ?? []) {
      visitedOut.add(edge.targetKey);
      frontierOut.push({ key: edge.targetKey, file: edge.target, hop: 1 });
    }
    const transitiveImports = [];
    while (frontierOut.length) {
      const current = frontierOut.shift();
      if (current.hop >= depth) continue;
      // Ensure non-candidate local files imported at hop >= 1 are also parsed on demand
      let edges;
      if (usedFastRgExtract) {
        edges = statSync(current.file, { throwIfNoEntry: false })?.isFile()
          ? getVerifiedOutgoing(current.file)
          : [];
      } else {
        edges = graph.outgoing.get(current.key);
        if (!edges && statSync(current.file, { throwIfNoEntry: false })?.isFile()) {
          edges = [];
          for (const { specifier, line } of getSpecifiers(current.file)) {
            const res = resolver.resolve(current.file, specifier);
            if (res.kind === 'local' && res.target) {
              edges.push({ target: res.target, targetKey: fileKey(res.target), line, specifier });
            }
          }
          graph.outgoing.set(current.key, edges);
        }
      }
      for (const edge of edges ?? []) {
        if (visitedOut.has(edge.targetKey)) continue;
        visitedOut.add(edge.targetKey);
        transitiveImports.push({
          file: describe(edge.target),
          via: describe(current.file),
          hop: current.hop + 1,
          line: edge.line,
          specifier: edge.specifier,
        });
        frontierOut.push({ key: edge.targetKey, file: edge.target, hop: current.hop + 1 });
      }
    }

    // BFS transitive importers (hops 2..depth)
    const visitedIn = new Set([seedKey]);
    const frontierIn = [];
    for (const edge of verifiedDirectImporters) {
      visitedIn.add(edge.fileKey);
      frontierIn.push({ key: edge.fileKey, file: edge.file, hop: 1 });
    }
    const transitiveImporters = [];
    while (frontierIn.length) {
      const current = frontierIn.shift();
      if (current.hop >= depth) continue;
      const callers = (graph.incoming.get(current.key) ?? []).sort((a, b) => a.file.localeCompare(b.file));
      for (const edge of callers) {
        if (visitedIn.has(edge.fileKey)) continue;
        const verified = verifyIncomingEdge(edge, current.key);
        if (!verified) continue;
        visitedIn.add(verified.fileKey);
        transitiveImporters.push({
          file: describe(verified.file),
          via: describe(current.file),
          hop: current.hop + 1,
          line: verified.line,
          specifier: verified.specifier,
        });
        frontierIn.push({ key: verified.fileKey, file: verified.file, hop: current.hop + 1 });
      }
    }

    result.transitiveImports = summarize(transitiveImports, limit);
    result.transitiveImporters = summarize(transitiveImporters, limit);
  }

  return result;
}

function bucketFolder(baseDir, file, folderDepth) {
  const relDir = toPosix(path.dirname(path.relative(baseDir, file)));
  if (!relDir || relDir === '.') return describe(baseDir);
  if (relDir.startsWith('..')) return describe(path.dirname(file));
  const parts = relDir.split('/').slice(0, folderDepth);
  return describe(path.join(baseDir, ...parts));
}

function traceFolders(context, seedDir, importerDirectory, limit, folderDepth, getSpecifiers, engineMode) {
  if (importerDirectory && !statSync(importerDirectory, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Importer directory does not exist: ${describe(importerDirectory)}`);
  }

  const projectFiles = collectProjectFiles(context.rootDir, context.config).filter(isLocal);
  const scopeFiles = projectFiles.filter((file) => (
    isInside(seedDir, file) || (importerDirectory && isInside(importerDirectory, file))
  )).sort();

  const resolver = createResolver(context.rootDir, context.config);
  let graph;
  if (engineMode !== 'node' && scopeFiles.length > 0) {
    let searchRoot = context.rootDir;
    if (!importerDirectory || isInside(seedDir, importerDirectory)) searchRoot = seedDir;
    else if (isInside(importerDirectory, seedDir)) searchRoot = importerDirectory;

    const rgMap = rgExtractProjectSpecifiers(engineMode, searchRoot, scopeFiles, getSpecifiers, true);
    if (rgMap) {
      graph = buildGraph(scopeFiles, resolver, (file) => rgMap.get(fileKey(file)) ?? []);
    } else {
      graph = buildGraph(scopeFiles, resolver, getSpecifiers);
    }
  } else {
    graph = buildGraph(scopeFiles, resolver, getSpecifiers);
  }

  const folderStats = new Map();
  function ensureFolder(name) {
    let entry = folderStats.get(name);
    if (!entry) {
      entry = { folder: name, files: 0, out: new Map(), inc: new Map() };
      folderStats.set(name, entry);
    }
    return entry;
  }

  for (const file of scopeFiles) {
    if (!isInside(seedDir, file)) continue;
    const fromFolder = bucketFolder(seedDir, file, folderDepth);
    ensureFolder(fromFolder).files++;
  }

  for (const file of scopeFiles) {
    const fromInSeed = isInside(seedDir, file);
    const fromFolder = bucketFolder(seedDir, file, folderDepth);
    const edges = graph.outgoing.get(fileKey(file)) ?? [];

    for (const edge of edges) {
      const toInSeed = isInside(seedDir, edge.target);
      if (!fromInSeed && !toInSeed) continue;
      const toFolder = bucketFolder(seedDir, edge.target, folderDepth);
      if (fromFolder === toFolder) continue;

      const sample = `${describe(file)}:${edge.line} -> ${describe(edge.target)}`;
      if (fromInSeed) {
        const outMap = ensureFolder(fromFolder).out;
        const existing = outMap.get(toFolder) ?? { folder: toFolder, edges: 0, sample };
        existing.edges++;
        outMap.set(toFolder, existing);
      }
      if (toInSeed) {
        const inMap = ensureFolder(toFolder).inc;
        const existing = inMap.get(fromFolder) ?? { folder: fromFolder, edges: 0, sample };
        existing.edges++;
        inMap.set(fromFolder, existing);
      }
    }
  }

  const folders = [...folderStats.values()]
    .sort((a, b) => a.folder.localeCompare(b.folder))
    .map(({ folder, files, out, inc }) => ({
      folder,
      files,
      imports: summarize([...out.values()].sort((a, b) => b.edges - a.edges || a.folder.localeCompare(b.folder)), limit),
      importers: summarize([...inc.values()].sort((a, b) => b.edges - a.edges || a.folder.localeCompare(b.folder)), limit),
    }));

  return {
    mode: 'folders',
    seed: describe(seedDir),
    project: context.projectLabel,
    importerDirectory: importerDirectory ? describe(importerDirectory) : null,
    folderDepth,
    filesScanned: scopeFiles.length,
    folders,
  };
}

function runTrace(projectArg, seed, importerDirectory, limit, depth, folderDepth, getSpecifiers, engineMode) {
  const context = resolveProjectContext(projectArg);
  const seedStat = statSync(seed, { throwIfNoEntry: false });
  if (!seedStat) {
    throw new Error(`Seed path does not exist: ${describe(seed)}`);
  }
  if (seedStat.isDirectory()) {
    return traceFolders(context, seed, importerDirectory, limit, folderDepth, getSpecifiers, engineMode);
  }
  return traceFile(context, seed, importerDirectory, limit, depth, getSpecifiers, engineMode);
}

function watchTrace(projectArg, seed, importerDirectory, limit, depth, folderDepth, engineMode) {
  const context = resolveProjectContext(projectArg);
  const projectDirectory = context.rootDir;
  const getSpecifiers = createParseCache(true);
  let timer;
  let previousGraph;
  let previousError;
  let firstTick = true;

  function refresh() {
    try {
      // Use rg/git-grep on initial scan (and for file --depth 1 pre-filtering); warm in-memory mtime+size cache handles subsequent edits.
      const isFolderSeed = Boolean(statSync(seed, { throwIfNoEntry: false })?.isDirectory());
      const tickEngine = (firstTick || (!isFolderSeed && depth === 1)) ? engineMode : 'node';
      const result = runTrace(projectArg, seed, importerDirectory, limit, depth, folderDepth, getSpecifiers, tickEngine);
      firstTick = false;
      const { importerFilesScanned, filesScanned, ...edges } = result;
      const graph = JSON.stringify(edges);
      if (graph !== previousGraph || previousError) {
        console.log(JSON.stringify(result));
      }
      previousGraph = graph;
      previousError = undefined;
    } catch (error) {
      if (error.message !== previousError) console.error(error.message);
      previousError = error.message;
    }
  }

  const watcher = watch(projectDirectory, { recursive: true }, (event, filename) => {
    if (filename) {
      const parts = filename.split(/[\\/]/);
      if (parts.some((p) => IGNORED_DIRS.has(p))) return;
      if (event === 'change' && !/\.(?:[cm]?[jt]sx?|jsonc?)$/i.test(filename) &&
          ![context.configPath, seed].includes(path.resolve(projectDirectory, filename))) return;
    }
    clearTimeout(timer);
    timer = setTimeout(refresh, 150);
  });
  watcher.on('error', (error) => {
    clearTimeout(timer);
    watcher.close();
    console.error(error.message);
    process.exitCode = 1;
  });
  refresh();
}

function parseNonNegativeInt(raw, name, min = 0) {
  const value = Number(raw);
  if (!String(raw).trim() || !Number.isSafeInteger(value) || value < min) {
    throw new Error(`${name} must be an integer >= ${min}.`);
  }
  return value;
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      limit: { type: 'string', default: '8' },
      depth: { type: 'string', default: '1' },
      'folder-depth': { type: 'string', default: '2' },
      engine: { type: 'string', default: 'auto' },
      watch: { type: 'boolean' },
    },
  });
  const [configArgument, seedArgument, directoryArgument, ...extraArguments] = positionals;
  if (!configArgument || !seedArgument || extraArguments.length) {
    throw new Error(
      'Usage: node trace-imports.cjs <tsconfig-jsconfig-or-dir> <seed-file-or-dir> [importer-directory] [--depth N] [--folder-depth N] [--limit N] [--engine auto|rg|node] [--watch]'
    );
  }
  if (!['auto', 'rg', 'node'].includes(values.engine)) {
    throw new Error('--engine must be one of: auto, rg, node.');
  }
  const limit = parseNonNegativeInt(values.limit, '--limit', 0);
  const depth = parseNonNegativeInt(values.depth, '--depth', 1);
  const folderDepth = parseNonNegativeInt(values['folder-depth'], '--folder-depth', 1);
  const seed = path.resolve(seedArgument);
  const importerDirectory = directoryArgument && path.resolve(directoryArgument);
  const engineMode = values.engine;

  if (values.watch) {
    watchTrace(configArgument, seed, importerDirectory, limit, depth, folderDepth, engineMode);
  } else {
    const getSpecifiers = createParseCache();
    console.log(JSON.stringify(runTrace(configArgument, seed, importerDirectory, limit, depth, folderDepth, getSpecifiers, engineMode)));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
