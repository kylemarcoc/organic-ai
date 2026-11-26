---
name: spider-web
description: Trace ownership, file relationships, and folder dependencies when a scoped search leaves routes, imports, consumers, tests, or configuration unclear.
---

# Spider Web

Use the agent's built-in file and text search (`rg` or equivalent) for direct,
single-step lookups such as finding a known filename, symbol, string, route, or
config key. Reach for Spider Web whenever you need multi-hop tracing,
alias/`#imports`/barrel resolution, name-collision disambiguation, or
folder-to-folder relationships—a single resolved pass replaces multiple search
turns, avoids false positives and missed transitive edges, and returns compact
structured output.

Build the map from the current working tree each time. Start with the owning app
or package and follow only connections that could affect the task.

## Find the owner

- Open an exact path directly. When you know the filename or a likely pattern,
  search by filename from the narrowest plausible directory. Use ripgrep when
  available, or the agent's equivalent file and text search.
  For example, `rg --files --no-require-git -g 'Orders.tsx' -- src/features`.
  This includes new, untracked files and respects ignored directories. Use
  `--iglob` for uncertain casing or filter a scoped file list with `rg -F` when
  the filename contains glob characters, such as `[id].tsx`.
- For a symbol, route, UI label, or error, use
  `rg -n -F --no-require-git -e '<exact anchor>' -- <app-or-package>` and inspect
  the matching declaration, route registration, or entry point.
- Follow the affected flow from entry point to owning implementation. Check
  its direct consumers and the test or config that exercises the same contract.
  Use the exact export, alias, route, flag, or test selector for each next search.

## Trace imports when useful

For JavaScript or TypeScript projects, run
[trace-imports.cjs](scripts/trace-imports.cjs) from the target repo. It is a
standalone, zero-dependency Node.js helper backed by ripgrep (`rg`) by default
with an automatic pure-Node fallback when `rg` is unavailable (override with
`--engine auto|rg|node`). It resolves relative imports, `tsconfig`/`jsconfig`
`extends`, `paths`, `baseUrl`, `NodeNext` extension rewrites, and
`package.json` `#imports` without spawning `tsc`. Pass a `tsconfig`/`jsconfig`
file (or a project directory to auto-detect config or scan plain JS/TS) and a
seed file or directory. An optional third argument narrows the directory
scanned for importers.

Direct imports and importers for one file:

```text
node .agents/skills/spider-web/scripts/trace-imports.cjs tsconfig.app.json src/features/orders/Orders.tsx src/features
```

Multi-hop trace across barrel files or intermediate modules (`--depth N`,
default `1`):

```text
node .agents/skills/spider-web/scripts/trace-imports.cjs tsconfig.app.json src/features/orders/Orders.tsx --depth 2
```

Folder-to-folder relationship map (pass a directory as the seed; use
`--folder-depth N`, default `2`, to control grouping granularity):

```text
node .agents/skills/spider-web/scripts/trace-imports.cjs tsconfig.app.json src --folder-depth 2
```

Each list shows up to eight matches and counts the rest; narrow the importer
directory or pass `--limit N` when you need more detail. In file mode, import
lines refer to the seed and importer lines refer to the listed consumer; when
`--depth` is greater than `1`, `transitiveImports` and `transitiveImporters`
include the bridging `via` file and `hop` count. In folder mode, each bucket
reports its file count, outgoing folder dependencies, incoming folder
dependents, edge counts, and a representative `file:line -> target` sample.

If an edge is unresolved (for example, a custom bundler alias defined only in
Vite/webpack config or a dynamic path), search for the exact symbol and module
specifier and check the app's bundler configuration when the task depends on it.

Use one-shot queries for agent tasks. Developers can append `--watch` in a
terminal to keep a file or folder map live during development (watch mode caches
unchanged files by mtime and size):

```text
node .agents/skills/spider-web/scripts/trace-imports.cjs tsconfig.app.json src/features/orders/Orders.tsx src --watch
```

Watch mode prints an initial map and updates it when additions, edits, or
removals change the reported connections. It watches the project root directory
and its subdirectories. Press Ctrl+C to stop watching.

## Decide what to inspect

- Read files that own, call, configure, or verify the affected behavior. Treat
  imports as leads and confirm the specific symbol participates in the task.
  Follow an extra hop across a barrel, route registry, or shared contract when
  it explains who uses the affected export or behavior.
- Keep shared packages, adjacent features, generated output, and tooling outside
  the search unless a concrete connection or task requirement leads there.
  Check framework conventions, indirect route registration, dynamic imports,
  API contracts, and test fixtures when static imports leave a relevant gap.
- Stop when you can name the owner, the affected consumers, and a way to verify
  the change. For a mapping request, give a short `file:line → relationship`
  list and mention useful exclusions by area. Call out unresolved links that
  could change the scope. For implementation, continue with the scoped change.

## Report the flow

Always include a flowchart in the final response when using Spider Web, whether
the task is mapping or implementation. Use a Mermaid `flowchart` in Markdown,
or a plain-text flowchart when Mermaid rendering is unavailable. Start at the
entry point or seed and show the verified path through the owner and relevant
consumers. Keep the diagram scoped to the task and label unresolved links if
they affect the result.
