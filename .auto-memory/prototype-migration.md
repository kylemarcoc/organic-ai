# Prototype migration verification

## Run a browser baseline for runnable HTML

On 2026-11-25, the workshop checklist sample in C:/Proj/sample verified the
same Playwright journey against the standalone template and its React migration.
Four Chrome cases passed across 390px and 1280px viewport widths, covering
invalid input, submission, and persistence after refresh.

When asked for end-to-end verification of migration guidance in a starter with
no app runner, use an isolated runnable sample and exercise the same acceptance
checks on both versions. Reassess the chosen fixtures and browser coverage
when a target project supplies its own runner, browser targets, or integrations.

## Show React ownership in the migrated source

On 2026-11-25, the Sample Todo migration initially put both pages and their
interaction logic in one entry module. The follow-up introduced route
composition, a list hook, a controlled title form, and a task repository.
The production browser suite passed at both viewport widths and verified
compatibility with existing task records after the split.

For runnable prototypes with distinct screens, map the route, UI state, and
persistence owners before porting event handlers. Revisit the boundaries when
the routes or storage requirements change.

## Compare rendered screens when introducing a CSS framework

On 2026-11-25, the Sample Todo production build matched the standalone HTML
screens pixel for pixel in Chrome at 390px and 1280px for the populated list,
create form, and edit form. The build kept the prototype styles and imported
Tailwind theme and utilities without Preflight.

When the migration must preserve the source styling, capture the same routes,
task data, and viewport sizes before and after the change. Reassess the CSS
reset if the target already defines one or the design is changing.

## Confirm the retained copy when reverting a migration

On 2026-11-25, the user confirmed that Sample Todo should remain migrated in
place at `C:/Proj/sample` and asked to remove the duplicate in the starter
workspace. When a migration exists at two paths and a revert could affect
either, identify which copy the user wants to keep before changing files.
