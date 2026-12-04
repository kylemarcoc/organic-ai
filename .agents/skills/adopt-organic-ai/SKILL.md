---
name: adopt-organic-ai
description: Adopt or upgrade Organic AI's engineering rules, Antigravity guardrails (.agents/rules.json), project memory, and selected skills in an existing repository without modifying application code or configs.
---

# Adopt Organic AI

Bring Organic AI's working guidance, guardrails, project memory template, and selected skills into an existing repository, or upgrade an earlier adoption while preserving local rules and customizations.

## 1. Resolve source, target, and mode

Use the Organic AI checkout as `<source>` and the existing project root as `<target>`.

1. **Resolve revisions:** Verify both paths and resolve the requested source commit (`HEAD` when unspecified) with `git -C <source> rev-parse --verify "<rev>^{commit}"`.
2. **Isolate committed source files:** Check `git -C <source> status --porcelain`. Unless the user explicitly requests uncommitted source changes, read adopted files strictly from the resolved commit (`git -C <source> show <commit>:<path>` or `git -C <source> archive <commit>`) whenever the requested commit differs from `HEAD` or `<source>` has uncommitted edits.
3. **Preserve pre-existing target work:** Snapshot `git -C <target> status --porcelain` before editing so unrelated dirty files are never overwritten, reverted, or misattributed. If a target guidance, skill, guardrail, or memory file scheduled for edits already has uncommitted local changes, integrate cleanly or stop and report any conflict before overwriting.
4. **Enforce guidance-only boundary:** Keep edits strictly within engineering guidance (`AGENTS.md`, `RULES.md`), `.agents/` (`rules.json`, `hooks.json`, `hooks/`, `memory/`, `skills/`, `agents/`), and `docs/` (`guardrails/`, `organic-ai-adoption.md`)—never modify application source code, `package.json`, build/lint/TS configs, or lockfiles.
5. **Select the execution mode:** Inspect `docs/organic-ai-adoption.md` in `<target>` (or target Git history if missing):
   - **Initial adoption:** No prior adoption record exists—follow [step 2](#2-fit-guidance-rulesjson-and-skills-initial-adoption), [step 4](#4-initialize-and-seed-project-memory), and [step 5](#5-verify-and-record-the-adoption).
   - **Upgrade:** Prior adoption exists at a different commit or scope—follow [step 3](#3-upgrade-existing-guidance), [step 4](#4-initialize-and-seed-project-memory), and [step 5](#5-verify-and-record-the-adoption).
   - **Same-commit, same-scope rerun:** Verify recorded files, `.agents/rules.json`, and local links are intact without re-merging instructions. Leave healthy guidance and memory untouched (`git status` empty unless memory seeding or a scope change was explicitly requested).

## 2. Fit guidance, rules.json, and skills (Initial adoption)

1. **Inspect target conventions:** Read the target's manifests (`package.json` or ecosystem equivalent), lockfile, scripts, CI configs, existing `AGENTS.md`, and `.agents/` directory to identify its actual stack, package manager, and verification commands.
2. **Initialize or merge root `AGENTS.md`:**
   - Preserve existing local rules and conventions; never overwrite project-specific instructions.
   - If the target has no root `AGENTS.md`, initialize one from its live docs, configs, and verified commands (do not run interactive `/init` slash commands in a shell).
   - Include (or link to) a concise (~20–30 line) codebase orientation map covering top-level boundaries, primary entry points, path aliases, generated/ignored directories, and key verification commands—avoid file-by-file inventories.
   - Add routing to `RULES.md`, `.agents/memory/README.md`, `.agents/rules.json` (when guardrails are adopted), `.agents/hooks.json` (when adopted), and each adopted skill or subagent.
3. **Copy core engineering rules:** Copy `RULES.md` into the target root (or merge into existing engineering rules if the target uses a single instruction file, updating links accordingly).
4. **Copy and curate guardrails, `.agents/rules.json`, and `.agents/hooks.json`:**
   - Always **omit** `docs/internal/maintenance.md` (source-only).
   - **React repositories:** Keep the target's established framework, tooling, state/data libraries, styling setup, and lockfile authoritative instead of pasting greenfield defaults. Copy `docs/guardrails/`, `.agents/rules.json`, `.agents/hooks.json`, and `.agents/hooks/guardrail-gate.mjs` (omit `.agents/hooks.json` and `.agents/hooks/` if the target does not use Antigravity hooks), then curate `.agents/rules.json` exclusions and Redux swaps to match the target stack per [Technology guardrails](../../../docs/guardrails/README.md#technology-guardrails).
   - **Non-React repositories:** Omit React-only sections of `AGENTS.md` and any non-applicable `docs/guardrails/frontend/` entries (or all of `docs/guardrails/frontend/` for backend/CLI repos). Keep only applicable `docs/guardrails/shared/`, `docs/guardrails/frontend/`, and `docs/guardrails/product/` entries in `.agents/rules.json` (or omit `.agents/rules.json`, `.agents/hooks.json`, `.agents/hooks/`, and `docs/guardrails/` entirely if none apply; omit `.agents/hooks.json` and `.agents/hooks/` when the target does not have a Node.js runtime or does not use Antigravity hooks).
5. **Select and copy skills and subagents:**
   - Omit `adopt-organic-ai` unless the user explicitly asks to vendor it into the target.
   - Omit `create-react-app` for existing apps unless the target is a monorepo or workspace that scaffolds new React apps.
   - Include `git-commit-push` when Git commit or pull-request workflows apply and local tooling does not supersede it.
   - Include `ui-ux-design` in repositories with web or frontend UI work; omit in backend-only or CLI repositories.
   - Include `code-reviewer` (`.agents/agents/code-reviewer.md`) in Antigravity repositories for independent diff and guardrail reviews; omit when the target does not use Antigravity subagents.
   - Copy each selected skill directory in full (`SKILL.md` and any `references/` or helper subdirectories) into `.agents/skills/<name>/` and each selected subagent into `.agents/agents/<name>.md`. Review existing same-named skills or subagents before merging instead of overwriting.
6. **Reconcile links:** Rewrite relative links whenever target paths differ, and remove or unlink references to omitted guardrails, omitted `.agents/hooks.json`, unselected skills or subagents, and `docs/internal/maintenance.md` so zero dangling links enter the target.

## 3. Upgrade existing guidance

1. **Recover baseline:** Read the previous source commit SHA and source-to-target path mappings from `docs/organic-ai-adoption.md`. If missing, check target Git history (`git -C <target> log -- docs/organic-ai-adoption.md AGENTS.md .agents/`); without a verifiable baseline, compare the requested source files against target files directly and report ambiguous differences.
2. **Diff upstream changes:** Inspect `git -C <source> diff --name-status <previous> <requested>` and path-scoped diffs (`git -C <source> diff <previous> <requested> -- <adopted-source-paths>`), including nested files inside adopted skill and guardrail directories.
3. **Apply updates safely in place:**
   - Integrate upstream improvements into the recorded target paths while preserving local `AGENTS.md` instructions, custom `.agents/rules.json` exclusions, and local skill or subagent edits. Report any conflict that needs a user decision rather than overwriting.
   - **Renames/moves:** Update target paths, adoption-record mappings, `.agents/rules.json` entries/exclusions, and inbound links.
   - **Upstream removals:** Delete the target copy and clean up its links only when it has no local target customizations; if locally modified, keep it intact and report the upstream removal for decision.
   - **Upstream additions:** Surface newly added skills, subagents, or guardrails matching the target stack as optional additions without silently expanding scope unless requested; update files within already-adopted guardrail directories and add exclusions in `.agents/rules.json` for newly added guardrails that do not match the target stack.

## 4. Initialize and seed project memory

1. **Template setup (every run):** Initialize or update `.agents/memory/README.md` from the source template, preserving existing valid `## Topics` links and pointing its rules link to the target's `RULES.md` (or merged section). Never copy Organic AI's own topic files under `.agents/memory/`.
2. **Audit existing memory (every run):** Check existing target `.agents/memory/` entries against the [memory maintenance limits](../../memory/README.md#format-and-maintenance-limits)—reconcile or retire stale entries, prune dead links or empty topic files, and avoid churning valid entries.
3. **Git-history seeding (initial adoption or when explicitly requested):**
   - Check `git -C <target> rev-parse --verify HEAD` and `git -C <target> rev-parse --is-shallow-repository`. Keep `## Topics` empty on unborn `HEAD`; disclose shallow depth when shallow.
   - Keep inspection bounded: start with `git -C <target> log --no-merges -n 200 --oneline` plus targeted `--grep` queries for reverts, regressions, workarounds, hotfixes, or constraints, and inspect `git show --stat <sha>` before narrow path diffs (excluding lockfiles, snapshots, and generated files).
   - Treat commit messages as unverified leads: verify every candidate against live target code, manifests, or tests, and accept only lessons that pass all 4 checks in the target's `.agents/memory/README.md` write gate. An empty `## Topics` list is valid when history yields no durable lessons.

## 5. Verify and record the adoption

1. **Boundary check:** Review `git -C <target> status` and `git -C <target> diff` to confirm pre-existing edits remain untouched and all adoption changes stay strictly within guidance, skills, subagents, memory, and docs.
2. **Validate `.agents/rules.json` and `.agents/hooks.json`:** Confirm valid JSON syntax, every listed `rules.json` `path` exists in the target, `exclude` entries match the target's actual stack, and (when adopted) `.agents/hooks/guardrail-gate.mjs` exists alongside `.agents/hooks.json`.
3. **Verify links and anchors:** Confirm 100% of introduced or modified relative Markdown links and `#heading` anchors resolve inside `<target>` across `AGENTS.md`, `RULES.md`, `.agents/memory/`, copied skills and subagents, `docs/guardrails/`, and `docs/organic-ai-adoption.md`.
4. **Verify documented commands:** Confirm setup and verification commands documented in `AGENTS.md` match live manifests, scripts, or CI configs.
5. **Write `docs/organic-ai-adoption.md`:** Record deterministic, repository-relative mappings only—never include timestamps, branch names, or machine-local checkout paths:
   - **Source commit:** 40-character commit SHA (or `unversioned` plus any previous verified baseline SHA if uncommitted source edits were explicitly requested).
   - **Adopted skills and subagents:** `<source-rel-path> -> <target-rel-path>` for each copied skill directory and subagent file.
   - **Adapted guidance and guardrails:** `<source-rel-path> -> <target-rel-path>` for `AGENTS.md`, `RULES.md`, `.agents/rules.json` (plus its active stack exclusions), `.agents/hooks.json` and `.agents/hooks/guardrail-gate.mjs` (when adopted), `.agents/memory/README.md`, and adopted `docs/guardrails/` paths.
   - **Intentional omissions and open items:** Stack-mismatched omissions and any unresolved conflict paths (keep the previous verified source SHA whenever a requested change remains unresolved).
6. **Idempotency check & report:** Confirm repeating the same adoption request with the same source revision and scope would produce an empty diff. Report the resolved source revision, adopted mappings and `.agents/rules.json` exclusions, Git history range reviewed (if seeded), memory entries added/updated/retired, checks run, and any open decisions.
