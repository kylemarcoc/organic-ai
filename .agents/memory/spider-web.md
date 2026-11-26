# Spider Web

## Fast zero-dependency import and folder tracer

On 2026-11-26, [trace-imports.cjs](../skills/spider-web/scripts/trace-imports.cjs)
was redesigned to remove its TypeScript 7 (`typescript/sync` + `tsc --traceResolution`)
subprocess dependency and run as a standalone zero-dependency Node.js helper
with ripgrep (`rg`) as its default scanning engine, a `git grep --no-index`
middle tier for direct `--depth 1` pre-filtering when `rg` is unavailable, and
an automatic pure-Node fallback with needle pre-filtering (`--engine auto|rg|node`). It parses `tsconfig`/`jsconfig` (`extends`,
`paths`, `baseUrl`, `moduleResolution`, `include`, `exclude`, `files`) and
`package.json` `#imports`, and also accepts a plain directory when no config
file exists. It supports direct file traces (`rg -l -F` / `git grep --no-index -l -F` / Node needle candidate pre-filtering
plus exact comment-aware parsing), multi-hop chains (`--depth N`, single-pass
`rg` extraction plus lazy exact verification of traversed files), and
folder-to-folder dependency maps (directory seed + `--folder-depth N`,
single-pass `rg` extraction with inline `/* ... */` block-comment and
odd-backtick multiline template-literal tracking; `--watch` switches folder
mode to the warm `mtime+size` Node cache after the initial tick).

Verified on Node 26 + ripgrep 16.0.0 with byte-for-byte JSON parity between
`--engine rg` and `--engine node` across inherited configs, `@/*` and custom
wildcard aliases, `#imports`, `index.*` dot-only relative imports (`.`, `..`,
`../..`), `.gitignore`d files included by `tsconfig`, comment/string and
multiline template-literal exclusion, plain JS repos, and `NodeNext` parity
(`./seed.js` resolves to `seed.ts` while extensionless `./seed` remains
unresolved). On realistic ~8 KB TypeScript files, the `rg` base is ~2.1× faster
at 300 files (~105–111 ms vs ~223–237 ms), ~4.0–4.7× faster at 1,500 files
(~198–244 ms vs ~894–1,101 ms), and ~5.0–6.1× faster at 4,000 files
(~480–610 ms vs ~2,763–3,076 ms).

Use built-in file/text search (`rg` or the agent's search tools) for direct
single-step lookups, and use Spider Web to cut LLM round-trips when aliases,
barrels, or folder boundaries obscure ownership or downstream impact. Fall back
to the [scoped search fallback](../skills/spider-web/SKILL.md#trace-imports-when-useful)
when a project relies on custom bundler-only aliases (for example in Vite or
webpack config outside `tsconfig`) or non-JS/TS edges. Reassess the resolver if
TypeScript project references or custom bundler resolvers become common blockers.
