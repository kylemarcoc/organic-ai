# Organic AI agent engineering

This repository contains reusable coding-agent skills and guidance for applying
them in target projects.
Read [RULES.md](RULES.md), check the [project learnings](.agents/memory/README.md),
and read every applicable active guardrail in
[docs/guardrails/](docs/guardrails/README.md) before drafting an implementation
plan or changing behavior. Inspect the relevant code, tests, manifests,
lockfile, and working tree before changing behavior.

## Working guidance

Load a project skill when explicitly invoked or when its workflow materially helps a complex or high-risk task. Handle routine edits and straightforward checks with existing project conventions; start with the most relevant skill and load another only when a distinct need emerges.

- Follow [codebase navigation rules](RULES.md#navigate-the-codebase) for owners, barrel/alias indirection, and blast-radius checks.
- Follow [project learnings](.agents/memory/README.md) and [memory workflow](RULES.md#learn-from-mistakes) across git-tracked and local memory before starting and closing a task.
- Skills: [Adopt Organic AI](.agents/skills/adopt-organic-ai/SKILL.md) (adopt/upgrade kit), [Create React App](.agents/skills/create-react-app/SKILL.md) (scaffold React app), [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md), and [UI/UX Design](.agents/skills/ui-ux-design/SKILL.md).
- Subagent: invoke read-only [Code Reviewer](.agents/agents/code-reviewer.md) for fresh-context reviews of substantive diffs against `RULES.md`, `.agents/memory/`, and active guardrails.
- Repo maintenance: follow [docs/internal/maintenance.md](docs/internal/maintenance.md) when editing this kit's guidance, guardrails, skills, hooks, or subagents.

## React projects

Follow the target repository's established framework, tooling, conventions, and lockfile first. New React projects default to TypeScript (app code, tests, scripts, and config where supported) and Tailwind CSS.

[.agents/rules.json](.agents/rules.json) registers active [tech guardrails](docs/guardrails/README.md#technology-guardrails) on demand (`trigger: model_decision`; curate exclusions and Redux/router swaps per repo), and [.agents/hooks.json](.agents/hooks.json) enforces reading applicable guardrails before plans and code edits (`PreToolUse`). Per [Validate decisions](RULES.md#validate-decisions), read every applicable active guardrail in [docs/guardrails/README.md](docs/guardrails/README.md) before planning or editing.
