# Prototype migration verification

## Run a browser baseline for runnable HTML

- **Date:** 2026-11-25
- **Scope:** End-to-end verification of prototype-to-React migration guidance
  in a starter with no app runner
- **Evidence:** The workshop checklist sample verified the same Playwright
  journey against the standalone template and its React migration. Four Chrome
  cases passed across 390px and 1280px viewport widths, covering invalid input,
  submission, and persistence after refresh.
- **Action:** Use an isolated runnable sample and exercise the same acceptance
  checks on both versions.
- **Reassess when:** A target project supplies its own runner, browser targets,
  or integrations.

## Show React ownership in the migrated source

- **Date:** 2026-11-25
- **Scope:** Runnable prototypes with distinct screens migrated to React
- **Evidence:** The Sample Todo migration initially put both pages and their
  interaction logic in one entry module. A follow-up split into route
  composition, a list hook, a controlled title form, and a task repository
  passed the production browser suite at 390px and 1280px and stayed compatible
  with existing task records.
- **Action:** Map the route, UI state, and persistence owners before porting
  event handlers.
- **Reassess when:** The routes or storage requirements change.

## Compare rendered screens when introducing a CSS framework

- **Date:** 2026-11-25
- **Scope:** Prototype-to-React migrations that introduce Tailwind CSS while
  preserving source styling
- **Evidence:** The Sample Todo production build matched the standalone HTML
  screens pixel for pixel in Chrome at 390px and 1280px for the populated list,
  create form, and edit form by keeping the prototype styles and importing the
  Tailwind theme and utilities without Preflight.
- **Action:** Capture the same routes, task data, and viewport sizes before and
  after the change when source styling must be preserved.
- **Reassess when:** The target already defines a CSS reset or the design is
  changing.

## Confirm the retained copy when reverting a migration

- **Date:** 2026-11-25
- **Scope:** Migrations present in both an original project directory and a
  starter workspace
- **Evidence:** User confirmation on 2026-11-25 specified keeping Sample Todo
  migrated in its original project directory and removing the duplicate in the
  starter workspace.
- **Action:** Identify which copy the user wants to keep before changing files
  whenever a migration exists at two paths and a revert could affect either.
- **Reassess when:** Only one copy exists or workspace rules disallow duplicate
  migration paths.
