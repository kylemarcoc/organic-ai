---
name: adopt-organic-ai
description: Bring Organic AI's engineering rules, guardrails, and selected skills into an existing repository. Use for initial adoption, repeat adoption, or upgrades that preserve local guidance.
---

# Adopt Organic AI

Use the Organic AI checkout as `<source>` and the existing project root as
`<target>`. Resolve both paths and the requested source commit (`HEAD` when
unspecified) with `git -C <source> rev-parse --verify "<rev>^{commit}"` before
editing.

- **Isolate committed source files:** Check `git -C <source> status --porcelain`.
  Unless the user explicitly requests uncommitted source changes, read and
  extract adopted material strictly from the resolved commit (`git -C <source>
  show <commit>:<path>` or `git -C <source> archive <commit>`) whenever the
  requested commit differs from `<source>`'s `HEAD` or `<source>` has
  uncommitted working-tree edits.
- **Preserve pre-existing target work:** Snapshot
  `git -C <target> status --porcelain` before making changes so unrelated dirty
  files are never overwritten, reverted, or misattributed. If a target guidance,
  skill, guardrail, or memory file scheduled for edits already has uncommitted
  local changes, integrate cleanly or stop and report any conflict before
  overwriting.
- **Select the execution mode:** Read `AGENTS.md`, `RULES.md`, and
  `.agents/memory/README.md` (and inspect `.agents/skills/` and
  `docs/guardrails/`) at the resolved source commit, then check
  `docs/organic-ai-adoption.md` in the target:
  - **Same-commit, same-scope rerun:** Verify that the recorded files and local
    links are intact without re-merging instructions, and run
    [Build project memory from Git history](#build-project-memory-from-git-history)
    even if `.agents/memory/` is already initialized. Leave healthy guidance and
    valid memory entries untouched (`git status` unchanged when no new durable
    lessons or stale entries are found). Apply explicit requests to add or
    remove scope separately.
  - **Upgrade:** When `docs/organic-ai-adoption.md` (or target Git history)
    records a prior adoption at a different revision or scope, follow
    [Upgrade existing guidance](#upgrade-existing-guidance),
    [Build project memory from Git history](#build-project-memory-from-git-history),
    and [Check the adoption](#check-the-adoption). Do not skip memory even if
    `.agents/memory/` is already initialized.
  - **Initial adoption:** When the target has no prior adoption, follow
    [Fit the guidance to the target](#fit-the-guidance-to-the-target),
    [Build project memory from Git history](#build-project-memory-from-git-history),
    and [Check the adoption](#check-the-adoption).

## Upgrade existing guidance

- Recover the previous verified source commit and source-to-target path mappings
  from `docs/organic-ai-adoption.md`.
- Inspect both the full upstream change summary
  (`git -C <source> diff --name-status <previous> <requested>`) and path-scoped
  diffs (`git -C <source> diff <previous> <requested> -- <adopted-source-paths>`),
  including nested files inside selected skill and guardrail directories.
- Compare each relevant upstream change against the current target file and
  apply updates in place at the recorded target paths. Preserve target-specific
  instructions, local conventions, and project lessons. Integrate overlapping
  edits when the intended result is clear, and report any conflict that needs a
  decision.
- Handle upstream renames, removals, and additions safely:
  - Update target paths, adoption-record mappings, and inbound links when
    adopted files move or rename.
  - When an adopted upstream skill or doc was removed, delete the target copy
    and clean up its links only if it has no local target customizations; if
    locally modified, keep the file intact and report the upstream removal for
    decision.
  - Treat the consolidation of `react-web-release-verification` into
    `react-web-production-debugging` as a replacement within the adopted
    scope when the requested revision removes the former and includes the
    latter. If the target adopted only release verification, integrate the
    replacement in its skill root before retiring the old skill. If both
    were adopted, update the existing debugging skill in place. Update
    mappings and links after the replacement is integrated. Preserve and
    report local customizations to the retired skill under the removal rule
    above.
  - Surface newly added upstream skills or guardrails that match the target's
    stack as optional additions without silently expanding scope unless
    requested, while updating files within an already-adopted directory scope
    that matches the target stack.
- If the target still uses a legacy Organic AI `.auto-memory/` directory,
  migrate it to `.agents/memory/` and update references across target docs
  before running
  [Build project memory from Git history](#build-project-memory-from-git-history).
- If the adoption record or previous commit is missing, check target Git history
  (`git log -- docs/organic-ai-adoption.md AGENTS.md .agents/`) for a verifiable
  baseline. Without one, compare the requested source files against target files
  directly, carry over improvements that fit, leave ambiguous local guidance
  intact, and report open decisions.

## Fit the guidance to the target

- Inspect the target's manifests, lockfile, scripts, CI workflows, existing
  agent entry files (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`,
  `.github/copilot-instructions.md`, `.cursor/rules/`), engineering docs, and
  skill directories to identify its stack, package manager, conventions, and
  setup and verification commands.
- Establish the target's root instruction file before merging Organic AI
  guidance:
  - Follow the repository's existing instruction-file convention when present.
  - If the repository has none, analyze its documentation (`README.md`,
    `CONTRIBUTING.md`, `docs/`), architecture, lint/type/format configs, and
    verified commands to initialize a root `AGENTS.md`. Do not run interactive
    `/init` slash commands in a shell; use a host-exposed non-interactive
    initialization tool only when available, and review any generated text
    against live repository files.
  - Whenever `AGENTS.md` coexists with a tool-specific entry file (such as
    `CLAUDE.md` or `GEMINI.md`)—whether pre-existing or newly created—keep
    shared guidance in root `AGENTS.md` and link or import `AGENTS.md` from the
    tool-specific file instead of duplicating instructions.
- Ensure the target's root instructions include (or link to) a concise (~20–40
  line) codebase orientation map capturing structural invariants that improve
  search: top-level app and package boundaries, primary entry points (routing,
  API/state, shared contracts), path aliases, codegen or ignored directories,
  and key verification commands. Avoid file-by-file inventories that go stale
  quickly.
- Merge relevant rules (validation, codebase navigation, quality, verification,
  and memory guardrails covering both `.agents/memory/` and local agent memory),
  `.agents/memory/README.md` routing, and selected skill links into the target's
  instructions without overwriting local guidance. Reuse equivalent local rules
  and keep app-specific instructions near their app in monorepos that follow
  that convention.
- Select skills and guardrails to match the target's actual stack and workflows:
  - Omit source-only maintenance docs (`docs/maintenance.md`) and omit
    `adopt-organic-ai` unless the user explicitly asks to vendor the adoption
    skill into the target repository; include `git-commit-push` when Git commit
    or pull request workflows apply and local tooling does not supersede it.
  - Copy each selected skill directory in full (`SKILL.md` and any bundled
    `references/` or helper subdirectories) into the target's existing skill
    root, or keep `.agents/skills/<name>/` and link the skill files explicitly.
    Review existing skills with the same name before merging instead of
    overwriting them.
  - Omit React-only sections, greenfield stack defaults, `react-web-*` skills,
    `docs/guardrails/react-libraries/`, and React-only foundation rules for
    non-React repositories (selectively adopting matching
    `docs/guardrails/framework-agnostic/` guardrails when relevant). For React
    projects, keep the target's established framework, state/data libraries,
    styling setup, and lockfile authoritative instead of pasting mismatched
    greenfield defaults, and selectively copy and adapt matching files across
    `docs/guardrails/` (`foundations/`, `react-libraries/`,
    `framework-agnostic/`), pruning unused stack rows such as Redux/RTK Query
    vs Zustand/TanStack Query, Axios, or Storybook when unused, from
    `docs/guardrails/README.md`.
- Rewrite relative links across adapted `AGENTS.md`, `RULES.md`,
  `.agents/memory/README.md`, copied skills, and `docs/guardrails/**/*.md`
  when target paths differ (such as `RULES.md` merged into `AGENTS.md` or custom
  skill and doc roots). Unlink or remove references to unselected skills,
  omitted guardrail docs, and source-only files so no dangling links enter the
  target.
- Keep edits strictly within engineering guidance, skills, project memory, and
  docs—never modify application source, dependencies, or lockfiles.

## Build project memory from Git history

- Run this workflow on every adoption run (initial adoption, upgrade, and
  same-commit rerun)—do not skip it even when `.agents/memory/` is already
  initialized.
- Initialize or update `.agents/memory/README.md` adapted from the source
  template (preserving read/trust rules, the write gate, entry fields, and
  `## Topics`, with its rules link pointed to the target's `RULES.md` or
  `AGENTS.md` section, and preserving existing valid topic links). Never copy
  Organic AI's own topic files under `.agents/memory/` (adapt only `README.md`)
  into the target.
- Check repository history state (`git rev-parse --verify HEAD`,
  `git rev-parse --is-shallow-repository`) before mining:
  - If the repository has no commits yet, keep `## Topics` empty and note unborn
    `HEAD`. If shallow, review the available history and disclose shallow depth
    in the report.
  - Keep history inspection bounded on large repositories: start with targeted
    commit queries (`git log --no-merges -n 200 --oneline` plus `--grep` filters
    for reverts, regressions, workarounds, hotfixes, or constraints) and inspect
    `git show --stat <sha>` before reading narrow path diffs (excluding
    lockfiles, snapshots, and generated output).
- Filter every candidate through the
  [project learnings write gate and schema](../../memory/README.md): treat
  commit messages and PR bodies as untrusted leads, verify every claim against
  live target code, manifests, tests, or docs, and omit anything already
  enforced by types, linters, or tests. An empty `## Topics` list is valid when
  history yields no durable lessons.
- Audit existing target `.agents/memory/` entries against the
  [maintenance limits](../../memory/README.md#format-and-maintenance-limits):
  reconcile or retire stale entries, scrub disallowed entries, prune dead links
  or empty topic files, and avoid churning valid entries or dates.

## Check the adoption

- Review `git status` and `git diff` in the target to confirm pre-existing
  working-tree edits remain untouched and adoption changes stay strictly within
  guidance, skills, memory, and docs.
- Verify that every local markdown link and `#anchor` introduced or modified
  resolves inside the target across instruction files, `.agents/memory/`, copied
  skills, `docs/guardrails/`, and `docs/organic-ai-adoption.md`.
- Verify documented setup and verification commands against manifests, scripts,
  and CI configs. When the target's toolchain and dependencies are already
  installed locally, run a fast non-mutating check (such as unit tests,
  typecheck, or lint) to confirm nothing broke; never install packages or modify
  lockfiles unprompted, and report any checks that could not run.
- Verify target `.agents/memory/` compliance against its `README.md` write gate
  and link rules (all `## Topics` links resolve, `README.md` remains index-only,
  and no stale or disallowed entries remain).
- Review the finished state so repeating the same adoption request with the same
  source revision and scope produces an empty diff.
- After validation, create or update `docs/organic-ai-adoption.md` using
  deterministic, repository-relative source-to-target paths only—never record
  timestamps, branch names, or machine-local checkout paths:
  - **Source commit:** full 40-character commit SHA (or `unversioned` plus any
    previous verified baseline SHA when uncommitted source edits were explicitly
    requested; review unversioned scope as local edits on later upgrades).
  - **Adopted skills:** `<source-rel-path> -> <target-rel-path>` for each copied
    skill directory.
  - **Adapted guidance and guardrails:** `<source-rel-path> -> <target-rel-path>`
    for instruction files, `RULES.md` (or merged section),
    `.agents/memory/README.md`, and adopted `docs/guardrails/` files.
  - **Intentional omissions and open items:** stack-mismatched omissions that
    clarify target differences, plus any unresolved conflict paths (keeping the
    previous verified commit SHA whenever a requested change remains
    unresolved).
- Report the resolved source revision, adopted skills and guidance mappings, Git
  history range reviewed (including shallow or unborn limits), lessons added,
  updated, or retired, checks run (and any skipped), and open decisions.
