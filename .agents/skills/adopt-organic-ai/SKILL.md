---
name: adopt-organic-ai
description: Bring Organic AI's engineering rules and selected skills into an existing repository. Use for initial adoption, repeat adoption, or upgrades that preserve local guidance.
---

# Adopt Organic AI

Use the Organic AI checkout as the source and the existing project as the
target. Resolve both paths and the requested source commit before editing. Use
the source's `HEAD` when the request gives no revision. Read `AGENTS.md`,
`RULES.md`, and `.agents/memory/README.md` at that commit and use the committed
versions of the material you adopt. Check for `docs/organic-ai-adoption.md`
in the target before choosing how to proceed.

## Upgrade existing guidance

- Use the adoption record to recover the previous source commit and the adopted
  scope. For the same commit and scope, check that the guidance and links are in
  place and leave a healthy adoption as is. Honor explicit requests to add or
  remove material separately from the revision change.
- Compare the recorded and requested commits in the source repository with
  `git diff <previous> <requested> -- <adopted-source-paths>`. Review additions,
  renames, and removals that affect the recorded scope, including files inside
  selected skill directories.
- Compare each relevant upstream change with the current target file. Apply the
  change in place using the recorded target paths. Preserve target-specific
  instructions, local edits, and project lessons. Where edits overlap, integrate
  both when the intended result is clear and report any conflict that needs a
  decision. Review affected links when paths move or disappear.
- If the record or previous commit is missing, check the target's adoption
  history for a verifiable baseline. Without one, compare the requested source
  against the target file by file. Carry over changes that fit, keep ambiguous
  target guidance intact, and report which decisions still need review.

## Fit the guidance to the target

- Inspect the target working tree, applicable agent instructions, engineering
  docs, and existing skills. Use manifests, scripts, and CI configuration to
  identify the target's setup and verification commands.
- Establish the target's root instruction file before merging Organic AI
  guidance. Follow the repository's existing instruction-file convention when
  one is present (`AGENTS.md`, `CLAUDE.md`, or another tool-specific entry
  file). If the repository has none:
  - Run the coding agent's `/init` workflow when the environment exposes one
    that you can invoke, then review the generated file against the actual
    repository so it stays concise and accurate.
  - When `/init` is unavailable or cannot be invoked directly, analyze the
    repository and initialize a root-level `AGENTS.md` grounded in its
    existing documentation (`README.md`, `CONTRIBUTING.md`, `docs/`),
    architecture, coding conventions (language, lint, and formatting configs),
    and verified development and verification commands.
  - When `/init` or the target's tooling uses a tool-specific entry file (such
    as `CLAUDE.md`) alongside `AGENTS.md`, keep shared guidance in root
    `AGENTS.md` and link or import `AGENTS.md` from the tool-specific file
    instead of duplicating instructions.
- Ensure the target's root instructions include (or link to) a concise
  (~20–40 line) codebase orientation map capturing structural invariants that
  improve search: top-level app and package boundaries, primary entry points
  (routing, API/state, shared contracts), path aliases or codegen and ignored
  directories, and key verification commands. Avoid verbose file-by-file
  inventories that go stale quickly.
- Merge relevant rules (including memory verification and write-gate guardrails
  covering both `.agents/memory/` and local agent memory), project memory, and
  skill links into the target's instruction file without overwriting local
  guidance. Reuse equivalent local guidance and keep app-specific instructions
  near the app where the repository uses that convention.
- Select skills based on the target's stack and workflows. Copy each selected
  skill directory with its references and scripts. Use the project's skill
  location if one exists, or keep the kit's layout and link the skill files
  explicitly. Review existing skills with the same name before merging.
- Keep edits within engineering guidance, skills, and docs. Use the target's
  established stack, package manager, and verification workflow.
  For React projects, selectively copy and adapt the relevant files in
  `docs/react-app-guardrails/` when their stack matches the target repository.

## Build project memory from Git history

- Review the target branch's available history with `git log`. Use `git show`
  to examine the diffs behind promising commits. Look for regressions that
  prompted a test, reverts that explain a constraint, recurring fixes, and
  decisions that still shape the project.
- Apply the [memory write gate](../../../RULES.md#learn-from-mistakes) to every
  candidate: check it against current code, manifests, tests, or docs, and
  reject commit summaries, file inventories, superseded fixes already enforced
  by code or tests, speculation, secrets, PII, raw logs, and machine-local
  paths or settings. Record only lessons that still apply and give a concrete
  next action with date and commit hash, scope and versions, current evidence,
  and a `Reassess when` trigger.
- Preserve the target's existing project memory directory (`.agents/memory/`,
  or a legacy `.auto-memory/` on upgrade) and audit existing entries against
  current code and the memory guardrails. Update matching entries in place,
  retire or flag contradicted entries, remove sensitive or machine-local data,
  and keep `README.md` strictly as a short index linked to topic files. Add
  topic files when the review yields verified lessons; an empty topic list is
  valid when the available history yields none.

## Check the adoption

- Review the target diff for scope and preservation of existing instructions.
  Resolve the local links and anchors introduced or changed, and verify any
  documented commands against the target's configuration.
- Verify `.agents/memory/` compliance: every topic link in
  `.agents/memory/README.md` resolves, retained or added entries include
  verified evidence and a `Reassess when` trigger, and no secrets, PII, raw
  logs, or machine-local paths were introduced.
- Review the proposed additions against the finished state so that repeating
  adoption with the same source and scope produces an empty diff.
- After validation and resolution of any open decisions, create or update
  `docs/organic-ai-adoption.md` in the target. Record the full source commit ID,
  the selected skill directories, and the source-to-target paths for adapted
  rules and guidance. Note intentional omissions when they explain how
  the target differs. Keep the record stable on a same-revision rerun and keep
  the previous verified commit when any requested change is unresolved.
- If the user explicitly requests uncommitted source changes, mark that scope
  as unversioned in the record. Keep any previously verified commit as the
  comparison point and review the unversioned changes as local edits on upgrade.
  Use an unversioned record when there is no verified commit to record.
- Report the source revision, adopted skills and guidance, the history reviewed,
  any project lessons added, updated, or retired, and the checks performed.
