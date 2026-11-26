# Pull requests and code review

Use the target project's contribution and approval rules. Apply this guidance
when preparing a change for review or deciding whether it is ready to merge.

## Prepare a pull request

- Give the PR a title that describes the outcome. Keep the diff focused on
  that outcome and link the issue or decision that prompted it, when available.
- Describe what changed, why, and how you verified it. List the checks and
  their results. If a relevant check remains pending, say what it needs.
  [Engineering rules](../RULES.md#verify-behavior)
- For visible UI changes, include screenshots or a short recording of the
  affected state. For a visual fix, show comparable before and after captures
  where possible. Identify the route, viewport, and state so reviewers can
  reproduce what they see.

Use this template when the project has no PR template of its own.

```markdown
## Summary

Describe what changed and why. Link the issue or decision if available.

## Verification

List checks run, their results, and any relevant checks still pending.

## UI evidence

For visible changes, attach screenshots or a recording and identify the route,
viewport, and state shown. Omit this section when it does not apply.
```

## Review a pull request

Start with the requested behavior and the affected users or callers. Check
whether verification covers the main path and the failures most likely to
matter. For UI changes, check affected keyboard, focus, and responsive behavior.
Check the relevant trust boundary when a change touches permissions, sensitive
data, untrusted content, or third-party code.
[Engineering rules](../RULES.md#verify-behavior)

- **Blocking.** Request changes for a concrete issue that should be resolved
  before merge, such as a regression, missing requirement, accessibility or
  security defect, or missing verification for a material risk. Point to the
  affected code or workflow, describe the consequence, and say what would
  resolve the concern. For example, "A rejected save clears the draft. Keep
  the edited values so the user can retry."
- **Suggestion.** Mark optional improvements as suggestions. For example,
  "Consider `handleSave` to match the surrounding handlers."

Approve when blocking concerns are resolved. Before merging, confirm the
project's required checks and approvals are complete.

### Read-only reviewer

Review the requested pull request or local diff using the project's instructions
and the review criteria above. Establish the base and scope, then follow the
changed code into affected callers and tests. Run focused checks when they fit
the session's read-only permissions.

Keep files, Git state, and the pull request unchanged. Return findings in the
current conversation. Lead with blocking findings and give the changed file
and line, triggering conditions, impact, and what would resolve the issue.
Label consequential optional improvements as suggestions. If there are no
blocking findings, say so and note any verification limits that affect the
review.

To use this role, give your agent this prompt and identify the review scope.
Use a read-only session if your agent supports one.

```text
Follow the Read-only reviewer section of docs/pull-requests-and-code-review.md.
Review this branch against main and return the findings here.
```
