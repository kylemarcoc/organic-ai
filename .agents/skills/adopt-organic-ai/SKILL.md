---
name: adopt-organic-ai
description: Bring Organic AI's engineering rules, documentation, and selected skills into an existing repository. Use for initial adoption, repeat adoption, or upgrades that preserve local guidance.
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
- Merge relevant rules, project memory, and skill links into the target's
  existing instructions. Follow the project's instruction-file convention, or
  use a root `AGENTS.md` when the project has none. When the target uses a
  tool-specific entry file (such as `CLAUDE.md`) alongside `AGENTS.md`, link
  or import `AGENTS.md` from it instead of duplicating guidance. Reuse
  equivalent local guidance and keep app-specific instructions near the app
  where the repository uses that convention.
- Select skills based on the target's stack and workflows. Copy each selected
  skill directory with its references and scripts. Use the project's skill
  location if one exists, or keep the kit's layout and link the skill files
  explicitly. Review existing skills with the same name before merging.
- Keep edits within engineering guidance, skills, and docs. Use the target's
  established stack, package manager, and verification workflow.

## Adopt the engineering docs

- Bring over [pull request and code review guidance](../../../docs/pull-requests-and-code-review.md)
  for projects that use pull requests. Keep the target's existing PR template,
  review rules, and required checks authoritative.
- For browser-based React projects, bring over the applicable sections of
  [React frontend conventions](../../../docs/frontend-conventions.md) and the
  [React project workflow](../../../docs/react-project-workflow.md). Use the
  workflow for app setup and prototype migration where those tasks apply.
- Merge the guidance into equivalent target docs where they exist. Put new
  guides in the target's established docs location, or under `docs/` if it
  has none. Adapt examples, commands, and conventions to the target.
- Link the adopted guides from the target's README, docs index, or applicable
  project instructions. Resolve references to rules and skills using the
  target's paths and equivalent guidance. Remove links to material omitted
  from the adoption.

## Build project memory from Git history

- Review the target branch's available history with `git log`. Use `git show`
  to examine the diffs behind promising commits. Look for regressions that
  prompted a test, reverts that explain a constraint, recurring fixes, and
  decisions that still shape the project.
- Check each candidate against the current code, tests, or docs. Record lessons
  that still apply and give a future agent a concrete action. Include the
  supporting commit hash, a link to current evidence where available, and
  when to apply or reassess the lesson. Keep sensitive details out of entries.
- Preserve the target's existing project memory directory (`.agents/memory/`,
  or a legacy `.auto-memory/` on upgrade) and update matching entries
  in place. If it needs an index, adapt the source index's recording
  instructions and link to the target's topic files. Add topic files when
  the review yields verified lessons. An empty topic list is valid when the
  available history yields none.

## Check the adoption

- Review the target diff for scope and preservation of existing instructions.
  Resolve the local links and anchors introduced or changed, and verify any
  documented commands against the target's configuration.
- Review the proposed additions against the finished state so that repeating
  adoption with the same source and scope produces an empty diff.
- After validation and resolution of any open decisions, create or update
  `docs/organic-ai-adoption.md` in the target. Record the full source commit ID,
  the selected skill directories, and the source-to-target paths for adapted
  rules, docs, and guidance. Note intentional omissions when they explain how
  the target differs. Keep the record stable on a same-revision rerun and keep
  the previous verified commit when any requested change is unresolved.
- If the user explicitly requests uncommitted source changes, mark that scope
  as unversioned in the record. Keep any previously verified commit as the
  comparison point and review the unversioned changes as local edits on upgrade.
  Use an unversioned record when there is no verified commit to record.
- Report the source revision, adopted skills and docs, the history reviewed,
  any project lessons added or updated, and the checks performed.
