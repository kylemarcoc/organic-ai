# Organic AI agent engineering

This repository contains reusable coding-agent skills and guidance for applying
them in target projects.
Read [RULES.md](RULES.md), check the [project learnings](.agents/memory/README.md),
and read every applicable active guardrail in
[docs/guardrails/](docs/guardrails/README.md) before drafting an implementation
plan or changing behavior. Inspect the relevant code, tests, manifests,
lockfile, and working tree before changing behavior.

## Working guidance

Load a project skill when the user explicitly invokes it or when its workflow
materially helps with a complex or high-risk task. Handle routine edits,
straightforward fixes, and ordinary checks with the existing project conventions.
Start with the most relevant skill and load another only when a distinct need
emerges. Judge by uncertainty, risk, and scope, even for a small diff.

Keep shared guidance usable across repository hosts and project stacks. Follow
the target project's conventions and scope framework or tool defaults to the
workflows that use them.

- Follow the [codebase navigation rules](RULES.md#navigate-the-codebase) when
  locating owners, tracing consumers across barrels or aliases, or checking the
  blast radius of a change.
- Follow the [project learnings index](.agents/memory/README.md) and
  [memory workflow](RULES.md#learn-from-mistakes) across both git-tracked and
  local agent memory before starting and before closing a task.
- Use [Adopt Organic AI](.agents/skills/adopt-organic-ai/SKILL.md) when asked
  to adopt or upgrade Organic AI guidance, guardrails, and skills in an
  existing repository.
- Use [Create React App](.agents/skills/create-react-app/SKILL.md) when asked
  to scaffold and verify a new React application.
- Use [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md)
  when asked to stage, commit, push, or open a pull request for the current
  task's changes.
- Use [UI/UX Design](.agents/skills/ui-ux-design/SKILL.md) when asked to design
  or refine an application's UI/UX, design system, or screen flows.
- Invoke the read-only [Code Reviewer](.agents/agents/code-reviewer.md)
  subagent for independent, fresh-context reviews of substantive diffs, PRs, or
  verification passes against `RULES.md`, `.agents/memory/`, and active
  guardrails.
- When editing this repository's guidance, guardrails, skills, or subagents,
  follow [docs/internal/maintenance.md](docs/internal/maintenance.md) to keep ownership
  single-sourced and links verified.

## React projects

Follow the target project's framework, tooling, runtime, browser support, and
more specific instructions. Before changing project-wide structure, assess its
workflows, existing conventions, and deployment constraints.
[.agents/rules.json](.agents/rules.json) registers the
[tech guardrails](docs/guardrails/README.md#technology-guardrails) in
Antigravity via on-demand model decision (`trigger: model_decision`; curate
default exclusions and Redux swaps per target repo), and
[.agents/hooks.json](.agents/hooks.json) enforces reading applicable guardrails
before plans and code edits (`PreToolUse`). Per
[Validate decisions](RULES.md#validate-decisions), read and follow the
applicable [tech guardrails](docs/guardrails/README.md) before planning or
editing—covering
[architecture boundaries](docs/guardrails/frontend/engineering/architecture.md),
[security boundaries](docs/guardrails/frontend/engineering/security.md),
[performance defaults](docs/guardrails/frontend/engineering/performance.md),
[accessibility defaults](docs/guardrails/frontend/design/accessibility.md),
[UI craft defaults](docs/guardrails/frontend/design/ui-craft.md),
[testing defaults](docs/guardrails/frontend/engineering/testing.md),
[error-handling defaults](docs/guardrails/frontend/engineering/error-handling.md),
[routing and URL state defaults](docs/guardrails/frontend/engineering/routing-and-url-state.md),
[release and deployment defaults](docs/guardrails/frontend/engineering/release-and-deployment.md),
[internationalization (i18n) defaults](docs/guardrails/frontend/design/i18n.md), and
per-technology rules across React, JavaScript, TypeScript, Tailwind CSS, Lucide React,
Zustand, TanStack Query, React Hook Form, React Router, Base UI, Zod, and Axios
(plus optional Payments & Billing, SEO & Analytics, Redux Toolkit, RTK Query, Storybook,
TanStack Router, TanStack Table, TanStack Virtual, and Motion).

Use TypeScript (including application code, tests, scripts, and config where
the runtime supports it) and Tailwind CSS as defaults for new React projects,
following the target repository's established conventions and lockfile when
extending an existing codebase.
