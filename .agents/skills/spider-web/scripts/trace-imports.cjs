const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmdirSync, rmSync, statSync, watch } = require('node:fs');
const { tmpdir } = require('node:os');
const { createRequire } = require('node:module');
const { parseArgs } = require('node:util');

function describe(file) {
  return (path.relative(process.cwd(), file) || '.').split(path.sep).join('/');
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

function loadCompiler(projectPath) {
  const fromProject = createRequire(projectPath);
  for (const prefix of ['typescript', 'typescript/unstable']) {
    try {
      const { API } = fromProject(prefix + '/sync');
      const { SyntaxKind } = fromProject(prefix + '/ast');
      const cli = path.join(path.dirname(fromProject.resolve('typescript/package.json')), 'bin', 'tsc');
      return { API, SyntaxKind, cli };
    } catch (error) {
      if (!['MODULE_NOT_FOUND', 'ERR_PACKAGE_PATH_NOT_EXPORTED', 'ERR_REQUIRE_ESM'].includes(error.code)) throw error;
    }
  }
  throw new Error('The project does not expose the TypeScript 7 sync API. Use a scoped symbol and module search.');
}

function readResolutions(cli, projectPath, composite, fileKey, seedKey, candidateKeys) {
  const scratch = composite ? mkdtempSync(path.join(tmpdir(), 'spider-web-')) : undefined;
  const buildInfo = scratch && path.join(scratch, 'project.tsbuildinfo');
  const incremental = buildInfo
    ? ['--incremental', '--tsBuildInfoFile', buildInfo]
    : ['--incremental', 'false'];
  let result;
  try {
    result = spawnSync(process.execPath, [
      cli, '-p', projectPath, '--noEmit', '--noCheck', '--pretty', 'false',
      '--traceResolution', ...incremental,
    ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000, windowsHide: true });
  } finally {
    if (buildInfo) {
      rmSync(buildInfo, { force: true });
      rmdirSync(scratch);
    }
  }
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const diagnostics = result.stdout.split(/\r?\n/).filter((line) => /error TS\d+:/.test(line));
    throw new Error(result.stderr.trim() || diagnostics.join('\n') || 'TypeScript resolution trace failed.');
  }

  const files = new Map();
  let pending;
  for (const line of result.stdout.split(/\r?\n/)) {
    const start = /^======== Resolving module '(.*)' from '(.*)'\. ========$/.exec(line);
    if (start) {
      const file = fileKey(start[2]);
      pending = file === seedKey || candidateKeys.has(file) ? { specifier: start[1], file } : undefined;
      continue;
    }
    if (!pending) continue;
    const success = /^======== Module name '(.*)' was successfully resolved to '(.*?)'(?: with Package ID '.*')?\. ========$/.exec(line);
    const failure = /^======== Module name '(.*)' was not resolved\. ========$/.exec(line);
    if ((success || failure)?.[1] !== pending.specifier) continue;

    const target = success?.[2];
    if (pending.file === seedKey || (target && fileKey(target) === seedKey)) {
      const imports = files.get(pending.file) ?? new Map();
      const targets = imports.get(pending.specifier) ?? new Set();
      targets.add(target);
      imports.set(pending.specifier, targets);
      files.set(pending.file, imports);
    }
    pending = undefined;
  }
  return files;
}

function moduleSpecifier(node, kinds) {
  switch (node.kind) {
    case kinds.ImportDeclaration:
    case kinds.ExportDeclaration:
      return node.moduleSpecifier;
    case kinds.ExternalModuleReference:
      return node.expression;
    case kinds.ImportType:
      return node.argument.literal;
    case kinds.CallExpression:
      if (node.expression.kind === kinds.ImportKeyword || node.expression.text === 'require') return node.arguments[0];
  }
}

function trace(projectPath, seed, importerDirectory, limit) {
  const { API, SyntaxKind, cli } = loadCompiler(projectPath);
  const api = new API({ cwd: path.dirname(projectPath) });
  try {
    return traceProject(api, SyntaxKind, cli, projectPath, seed, importerDirectory, limit);
  } finally {
    api.close();
  }
}

function traceProject(api, kinds, cli, projectPath, seed, importerDirectory, limit) {
  const fileKey = (file) => {
    const normalized = path.normalize(file);
    return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
  };
  const seedKey = fileKey(seed);
  const { fileNames: projectFiles, options } = api.parseConfigFile(projectPath);
  if (!projectFiles.some((file) => fileKey(file) === seedKey)) {
    throw new Error(`${describe(seed)} is outside this config. Choose the config that includes the seed.`);
  }
  if (importerDirectory && !statSync(importerDirectory, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Importer directory does not exist: ${describe(importerDirectory)}`);
  }

  const candidates = projectFiles.filter((file) => (
    fileKey(file) !== seedKey && isLocal(file) &&
    (!importerDirectory || isInside(importerDirectory, file))
  ));
  const candidateKeys = new Set(candidates.map(fileKey));
  const resolutions = readResolutions(cli, projectPath, options.composite, fileKey, seedKey, candidateKeys);
  const snapshot = api.updateSnapshot({ openProjects: [projectPath] });
  const { program } = snapshot.getProject(projectPath);

  function readImports(file, accept) {
    const entries = resolutions.get(fileKey(file));
    if (!entries || ![...entries.values()].some((targets) => [...targets].some(accept))) return [];
    const source = program.getSourceFile(file);
    if (!source) throw new Error(`Unable to read ${describe(file)}`);

    const matches = new Map();
    function visit(node) {
      const specifierNode = moduleSpecifier(node, kinds);
      if (specifierNode?.kind === kinds.StringLiteral || specifierNode?.kind === kinds.NoSubstitutionTemplateLiteral) {
        const specifier = specifierNode.text;
        for (const target of entries.get(specifier) ?? []) {
          if (!accept(target)) continue;
          const key = target ? fileKey(target) : specifier;
          if (!matches.has(key)) {
            const { line } = source.getLineAndCharacterOfPosition(specifierNode.getStart(source));
            matches.set(key, { target, line: line + 1, specifier });
          }
        }
      }
      node.forEachChild(visit);
    }
    visit(source);
    return [...matches.values()];
  }

  const outgoing = readImports(seed, (target) => !target || isLocal(target));
  const importers = candidates.sort().flatMap((file) => (
    readImports(file, (target) => target && fileKey(target) === seedKey)
      .map(({ line, specifier }) => ({ file: describe(file), line, specifier }))
  ));

  return {
    seed: describe(seed),
    project: describe(projectPath),
    importerDirectory: importerDirectory ? describe(importerDirectory) : null,
    importerFilesScanned: candidates.length,
    imports: summarize(outgoing.filter(({ target }) => target)
      .map(({ target, line, specifier }) => ({ file: describe(target), line, specifier })), limit),
    importers: summarize(importers, limit),
    unresolvedImports: summarize(outgoing.filter(({ target }) => !target), limit),
  };
}

function watchTrace(projectPath, seed, importerDirectory, limit) {
  const projectDirectory = path.dirname(projectPath);
  let timer;
  let previousGraph;
  let previousError;

  function refresh() {
    try {
      const result = trace(projectPath, seed, importerDirectory, limit);
      const { importerFilesScanned, ...edges } = result;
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
      if (parts.includes('.git') || parts.includes('node_modules')) return;
      if (event === 'change' && !/\.(?:[cm]?[jt]sx?|jsonc?)$/i.test(filename) &&
          ![projectPath, seed].includes(path.resolve(projectDirectory, filename))) return;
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

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      limit: { type: 'string', default: '8' },
      watch: { type: 'boolean' },
    },
  });
  const [configArgument, seedArgument, directoryArgument, ...extraArguments] = positionals;
  if (!configArgument || !seedArgument || extraArguments.length) {
    throw new Error('Usage: node trace-imports.cjs <tsconfig-or-jsconfig> <seed-file> [importer-directory] [--limit N] [--watch]');
  }
  const limit = Number(values.limit);
  if (!values.limit.trim() || !Number.isSafeInteger(limit) || limit < 0) {
    throw new Error('--limit must be a nonnegative integer.');
  }
  const projectPath = path.resolve(configArgument);
  const seed = path.resolve(seedArgument);
  const importerDirectory = directoryArgument && path.resolve(directoryArgument);
  if (values.watch) {
    watchTrace(projectPath, seed, importerDirectory, limit);
  } else {
    console.log(JSON.stringify(trace(projectPath, seed, importerDirectory, limit)));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
