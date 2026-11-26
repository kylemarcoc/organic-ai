---
name: adopt-organic-ai
description: Bring Organic AI's engineering guidance and selected skills into an existing repository. Use for an initial adoption or a repeat of the same adoption workflow.
---

# Adopt Organic AI

Use the Organic AI checkout as the source and the existing project as the
target. Resolve both paths before editing. Read the source `AGENTS.md`,
`RULES.md`, and `.auto-memory/README.md` for the guidance this workflow adapts.

## Fit the guidance to the target

- Inspect the target working tree, applicable `AGENTS.md` files, engineering
  docs, and any existing skills. Use manifests, scripts, and CI configuration
  to identify the target's setup and verification commands.
- Merge relevant rules and skill links into the target's existing instructions.
  Create a root `AGENTS.md` if needed. Reuse equivalent local guidance and
  keep app-specific instructions near the app where the repository uses
  that convention.
- Select skills based on the target's stack and workflows. Copy each selected
  skill directory with its references and scripts. Review existing skills
  with the same name before merging. Bring over supporting docs where useful
  and update relative links to fit the target layout. Adapt or remove links
  to guidance omitted from the adoption.
- Keep edits within agent guidance and its supporting files. Use the target's
  established stack, package manager, and verification workflow.

## Build project memory from Git history

- Review the target branch's available history with `git log`. Use `git show`
  to examine the diffs behind promising commits. Look for regressions that
  prompted a test, reverts that explain a constraint, recurring fixes, and
  decisions that still shape the project.
- Check each candidate against the current code, tests, or docs. Record lessons
  that still apply and give a future agent a concrete action. Include the
  supporting commit hash, a link to current evidence where available, and
  when to apply or reassess the lesson. Keep sensitive details out of entries.
- Preserve the target's existing `.auto-memory/` and update matching entries
  in place. If it needs an index, adapt the source index's recording
  instructions and link to the target's topic files. Add topic files when
  the review yields verified lessons. An empty topic list is valid when the
  available history yields none.

## Check the adoption

- Review the target diff for scope and preservation of existing instructions.
  Resolve the local links and anchors introduced or changed, and verify any
  documented commands against the target's configuration.
- Review the proposed additions against the finished state so that repeating
  adoption with the same source and scope produces no duplicate guidance.
- Report the adopted skills and docs, the history reviewed and any project
  lessons added or updated, and the checks performed.
