---
name: adopt-organic-ai
description: Adopt or upgrade Organic AI's engineering rules, Antigravity guardrails (.agents/rules.json), project memory, and selected skills in an existing repository without modifying application code or configs.
---

# Adopt Organic AI

Adopt or upgrade Organic AI's guidance, guardrails, hooks, project memory, and selected skills in an existing repository while preserving local rules and customizations.

## 1. Resolve source, target, and mode

Use the Organic AI checkout as `<source>` and the target project root as `<target>`.

1. **Resolve commit:** Verify both paths and resolve the requested source commit (`HEAD` by default) via `git -C <source> rev-parse --verify "<rev>^{commit}"`.
2. **Isolate committed source files:** Check `git -C <source> status --porcelain`. Unless uncommitted source edits were explicitly requested, read source files from the resolved commit (`git -C <source> show <commit>:<path>` or `git -C <source> archive <commit>`) when `<commit> != HEAD` or `<source>` is dirty.
3. **Preserve target work:** Snapshot `git -C <target> status --porcelain` first; never overwrite, revert, or misattribute unrelated dirty or untracked files. Integrate cleanly or stop and report conflicts if a target guidance/memory file already has uncommitted local edits.
4. **Guidance-only boundary:** Touch only `AGENTS.md`, `RULES.md`, `.agents/` (`rules.json`, `hooks.json`, `hooks/`, `memory/`, `skills/`, `agents/`), and `docs/` (`guardrails/`, `organic-ai-adoption.md`)—never app source code, `package.json`, build/lint/TS configs, or lockfiles.
5. **Choose mode** from `docs/organic-ai-adoption.md` (or target Git history if absent):
   - **Initial adoption:** Follow [step 2](#2-fit-guidance-rulesjson-and-skills-initial-adoption), [step 4](#4-initialize-and-seed-project-memory), and [step 5](#5-verify-and-record-the-adoption).
   - **Upgrade:** Follow [step 3](#3-upgrade-existing-guidance), [step 4](#4-initialize-and-seed-project-memory), and [step 5](#5-verify-and-record-the-adoption).
   - **Same-commit, same-scope rerun:** Verify recorded files, `.agents/rules.json`, and links; leave healthy guidance and memory untouched (`git status` empty unless seeding or scope change was requested).

## 2. Fit guidance, rules.json, and skills (Initial adoption)

1. **Inspect target stack:** Read manifests (`package.json` or equivalent), lockfile, scripts, CI configs, existing `AGENTS.md`, and `.agents/` to identify real stack, package manager, and verification commands.
2. **Initialize or merge `AGENTS.md`:**
   - Preserve existing local rules; never overwrite project-specific instructions.
   - If absent, create from live docs, configs, and verified commands (do not invoke `/init` in shell).
   - Include or link a concise (~20–30 line) codebase orientation map (boundaries, entry points, path aliases, ignored dirs, verification commands—no file inventories).
   - Route to `RULES.md`, `.agents/memory/README.md`, adopted guardrails (`.agents/rules.json`, `.agents/hooks.json`), and each adopted skill/subagent.
3. **Copy `RULES.md`:** Copy to target root (or merge into a single instruction file, updating links).
4. **Copy and curate guardrails, `rules.json`, and `hooks.json`:**
   - Always **omit** `docs/internal/maintenance.md` (source-only).
   - **React repos:** Keep target framework, tooling, and lockfile authoritative. Copy `docs/guardrails/`, `.agents/rules.json`, `.agents/hooks.json`, and `.agents/hooks/guardrail-gate.mjs` (omit hooks if target does not use Antigravity hooks or Node.js), then curate `.agents/rules.json` exclusions and Redux/router swaps per [Technology guardrails](../../../docs/guardrails/README.md#technology-guardrails).
   - **Non-React repos:** Omit React-only `AGENTS.md` sections and non-applicable `docs/guardrails/frontend/` files—pruning matching entries in `.agents/rules.json`—or omit all of `docs/guardrails/`, `rules.json`, and hooks if none apply (always omit hooks without Node.js or Antigravity hooks).
5. **Select skills and subagents:**
   - Omit `adopt-organic-ai` unless vendoring is requested; omit `create-react-app` unless target scaffolds new React apps (e.g., monorepo).
   - Include `git-commit-push` when Git/PR workflows apply; `ui-ux-design` for web/frontend UI repos; `code-reviewer` (`.agents/agents/code-reviewer.md`) for Antigravity repos.
   - Copy each selected skill directory in full (including `references/`/helpers) to `.agents/skills/<name>/` and subagents to `.agents/agents/<name>.md`; merge rather than overwrite existing same-named customizations.
6. **Reconcile links:** Rewrite changed relative paths and unlink omitted guardrails, hooks, skills, subagents, and `docs/internal/maintenance.md` so zero dangling links enter `<target>`.

## 3. Upgrade existing guidance

1. **Recover baseline:** Read previous source SHA and mappings from `docs/organic-ai-adoption.md` (fallback: `git -C <target> log -- docs/organic-ai-adoption.md AGENTS.md .agents/`; if none exists, compare directly and report ambiguities).
2. **Diff upstream:** Run `git -C <source> diff --name-status <prev> <req>` and path-scoped diffs across adopted paths (including nested skill/guardrail files).
3. **Integrate in place:** Preserve local `AGENTS.md` rules, custom `.agents/rules.json` exclusions, and local skill/subagent edits; report conflicts for decision.
   - **Renames/moves:** Update target paths, adoption mappings, `rules.json`, and inbound links.
   - **Upstream removals:** Delete and clean links only if unmodified locally; otherwise keep and report.
   - **Upstream additions:** Surface new matching skills/subagents/guardrails without silently expanding scope; update already-adopted guardrail dirs and exclude stack-mismatched new guardrails in `.agents/rules.json`.

## 4. Initialize and seed project memory

1. **Template setup (every run):** Copy/update `.agents/memory/README.md`, preserving existing valid `## Topics` links and pointing rules to target's `RULES.md`. Never copy Organic AI's own topic files.
2. **Audit existing memory (every run):** Reconcile or retire stale entries and prune dead links/empty files per [memory maintenance limits](../../memory/README.md#format-and-maintenance-limits).
3. **Git-history seeding (initial adoption or when requested):**
   - Check `git -C <target> rev-parse --verify HEAD` and `--is-shallow-repository` (leave `## Topics` empty on unborn `HEAD`; disclose shallow clones).
   - Bound inspection: `git -C <target> log --no-merges -n 200 --oneline` + targeted `--grep` (revert/regression/workaround/hotfix/constraint) + `git show --stat` before narrow path diffs (skip lockfiles/snapshots/generated files).
   - Verify every candidate against live code/manifests/tests and accept only entries passing all 4 write-gate checks in `.agents/memory/README.md` (empty `## Topics` is valid).

## 5. Verify and record the adoption

1. **Boundary check:** Confirm via `git -C <target> status` and `diff` that pre-existing work is untouched and edits stay within guidance, `.agents/`, and `docs/`.
2. **Config check:** Validate JSON in `.agents/rules.json` and `.agents/hooks.json`, confirm every `rules.json` `path` exists, exclusions match the target stack, and `.agents/hooks/guardrail-gate.mjs` exists when `hooks.json` is adopted.
3. **Link check:** Verify 100% of introduced/modified relative Markdown links and `#heading` anchors resolve in `<target>`.
4. **Command check:** Verify documented `AGENTS.md` commands match live manifests, scripts, or CI configs.
5. **Write `docs/organic-ai-adoption.md`** (deterministic repo-relative mappings only—no timestamps, branch names, or machine-local paths):
   - **Source commit:** 40-char SHA (or `unversioned` + previous verified SHA if uncommitted source edits were requested).
   - **Adopted skills and subagents:** `<source-rel> -> <target-rel>`.
   - **Adapted guidance and guardrails:** `<source-rel> -> <target-rel>` for `AGENTS.md`, `RULES.md`, `.agents/rules.json` (+ exclusions), `.agents/hooks.json` & `.agents/hooks/guardrail-gate.mjs` (when adopted), `.agents/memory/README.md`, and adopted `docs/guardrails/`.
   - **Intentional omissions and open items:** Stack-mismatched omissions and unresolved conflicts (retain previous verified SHA while any requested item remains unresolved).
6. **Idempotency & report:** Confirm rerunning the same revision/scope yields an empty diff. Report resolved commit, mappings/exclusions, Git range reviewed, memory changes, checks run, and open decisions.
