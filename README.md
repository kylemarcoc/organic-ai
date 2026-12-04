# Organic AI

Organic AI provides reusable skills and working guidance for Antigravity.
The kit includes shared engineering workflows and optional React guidance.

## Adopt in an existing repository

Open Antigravity in the target repository and give it this prompt with your
local checkout paths. The [adoption skill](.agents/skills/adopt-organic-ai/SKILL.md)
merges the rules, `.agents/rules.json` guardrails, `.agents/hooks.json`
guardrail gate, project memory template, and selected skills into the target
repo without modifying application code or configs.

```text
Read and follow /path/to/organic-ai/.agents/skills/adopt-organic-ai/SKILL.md
to adopt Organic AI from /path/to/organic-ai into /path/to/target-repo.
```

The target's `docs/organic-ai-adoption.md` records the source commit and
mappings for repeatable upgrades (see
[Upgrade existing guidance](.agents/skills/adopt-organic-ai/SKILL.md#3-upgrade-existing-guidance)).

## Use the guidance

- [AGENTS.md](AGENTS.md) routes tasks to skills, rules, and project memory in
  Antigravity.
- [RULES.md](RULES.md) defines how to verify work, guard agent memory, and
  record durable lessons.
- [Project learnings](.agents/memory/README.md) enforces the project memory
  write gate and records verified lessons from prior work.
- [Tech guardrails](docs/guardrails/README.md) organizes concise, enforceable
  guardrails into `shared/` (stack-agnostic languages and libraries),
  `frontend/` (`engineering/`, `design/`, and `libraries/` including optional
  Redux Toolkit, RTK Query, Storybook, TanStack Router, TanStack Table,
  TanStack Virtual, and Motion), and optional `product/` (Payments &
  Billing, SEO & Analytics).
- [Code Reviewer](.agents/agents/code-reviewer.md) provides an independent,
  read-only Antigravity subagent for fresh-context diff and guardrail reviews.
- [Ship & Host Guide](docs/guides/ship-and-host.md) outlines a 2026 end-to-end
  post-implementation delivery flow and hosting defaults across web,
  containerized backends, mobile, and desktop apps.

## Skill catalog

Choose the skill that matches the task and give the agent the relevant inputs.
For routine edits and straightforward fixes, follow the project's existing
conventions (see [skill selection guidance](AGENTS.md#working-guidance)).

| Skill | Use it for | Example prompt | What to have on hand |
| --- | --- | --- | --- |
| [Adopt Organic AI](.agents/skills/adopt-organic-ai/SKILL.md) | Adopt or upgrade Organic AI guidance, `.agents/rules.json` guardrails, `.agents/hooks.json` guardrail gate, project memory, and selected skills in an existing repository. | “Adopt Organic AI in this repo and seed its project memory from Git history.” | Local paths to the Organic AI checkout and the target repository (plus optional source commit SHA). |
| [Create React App](.agents/skills/create-react-app/SKILL.md) | Scaffold and verify a new React app aligned with Organic AI guardrails. | “Create a new Vite + React + TypeScript app for an expense tracker.” | Target directory, app scope/framework preference (default Vite SPA), and any required capabilities. |
| [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md) | Commit or publish the current task's changes when requested. | “Commit and push the filter fix, then open a draft PR.” | The task's diff and, for publishing, access to the intended remote and repository host. |
| [UI/UX Design](.agents/skills/ui-ux-design/SKILL.md) | Design or refine an application's UI/UX, semantic design tokens, core primitives, and responsive flows with live browser critique. | “Design a clean, responsive dashboard UI and token system for our invoice tracker.” | Target app or routes, product goals/audience, and any existing brand or design-system constraints. |
