# Organic AI

Organic AI provides reusable skills and working guidance for Antigravity.
The kit includes shared engineering workflows and optional React guidance.

## Use the guidance

- [AGENTS.md](AGENTS.md) routes tasks to skills, rules, and project memory in
  Antigravity.
- [RULES.md](RULES.md) defines how to verify work, guard agent memory, and
  record durable lessons.
- [Project learnings](.agents/memory/README.md) enforces the project memory
  write gate and records verified lessons from prior work.
- [Tech guardrails](docs/guardrails/README.md) organizes concise, enforceable
  guardrails into `foundations/`, `react-libraries/`, and `framework-agnostic/`
  for the default React stack (plus optional Redux Toolkit and RTK Query) and
  reusable JavaScript/TypeScript/web tools (plus optional Storybook).

## Skill catalog

Choose the skill that matches the task and give the agent the relevant inputs.
For routine edits and straightforward fixes, follow the project's existing
conventions (see [skill selection guidance](AGENTS.md#working-guidance)).

| Skill | Use it for | Example prompt | What to have on hand |
| --- | --- | --- | --- |
| [Create React App](.agents/skills/create-react-app/SKILL.md) | Scaffold and verify a new React app aligned with Organic AI guardrails. | “Create a new Vite + React + TypeScript app for an expense tracker.” | Target directory, app scope/framework preference (default Vite SPA), and any required capabilities. |
| [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md) | Commit or publish the current task's changes when requested. | “Commit and push the filter fix, then open a draft PR.” | The task's diff and, for publishing, access to the intended remote and repository host. |
