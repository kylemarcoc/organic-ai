---
name: spider-web
description: Trace ownership and downstream impact in an app when a scoped search leaves routes, imports, consumers, tests, or configuration unclear.
---

# Spider Web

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

For a JavaScript or TypeScript app with the TypeScript 7 sync API available, run
[trace-imports.cjs](scripts/trace-imports.cjs) from the target repo. Pass the
owning `tsconfig` or `jsconfig` and the seed source file. Use the app config
that includes source files, such as `tsconfig.app.json` in a solution setup.
An optional final directory narrows the search for importers. Use the installed
path to the script if the skill lives elsewhere in the target.

```text
node .agents/skills/spider-web/scripts/trace-imports.cjs tsconfig.app.json src/features/orders/Orders.tsx src/features
```

The helper reports direct imports and importers, including resolved aliases
and re-exports. Import lines refer to the seed and importer lines refer to the
listed consumer. Each list shows up to eight matches and counts the rest.
Narrow the importer directory or use `--limit N` if you need more detail.
Each run reads the current config and source, so new files appear as soon as
the config includes them and an import connects them. Check callers and tests
outside that scope when the change can affect them.
The helper uses the project's TypeScript 7 sync API for configuration and
source locations and reads the compiler's `--traceResolution` output for
resolved paths. TypeScript 7.0 exposes the sync API as an experimental export.
When a file uses the same specifier in multiple resolution modes, the helper
can list multiple targets at the first occurrence of that specifier.

If the helper is unavailable or an edge is unresolved, search for the exact
symbol and module specifier and check the app's resolver configuration when the
task depends on it.

Use one-shot queries for agent tasks. Developers can append `--watch` in a
terminal to keep a file's import map live during development.

```text
node .agents/skills/spider-web/scripts/trace-imports.cjs tsconfig.app.json src/features/orders/Orders.tsx src --watch
```

Watch mode prints an initial map and updates it when additions, edits, or
removals change the reported connections. It watches the directory containing
the selected config and its subdirectories. Query again for changes outside
that directory, and press Ctrl+C to stop watching.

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
