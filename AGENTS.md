# Organic AI agent engineering

This repository contains reusable coding-agent skills and guidance for applying
them in target projects.
Read [RULES.md](RULES.md) and check the [project learnings](.agents/memory/README.md)
before choosing an approach. Inspect the relevant code, tests, manifests,
lockfile, and working tree before changing behavior.

## Working guidance

Load a project skill when the user explicitly invokes it or when its workflow
materially helps with a complex or high-risk task. Handle routine edits,
straightforward fixes, and ordinary checks with the existing project conventions.
Start with the most relevant skill and load another only when a distinct need
emerges. Judge by uncertainty, risk, and scope, even for a small diff.

Keep shared guidance usable across coding agents, repository hosts, and project
stacks. Follow the target project's conventions and scope framework or tool
defaults to the workflows that use them.

- Follow the [codebase navigation rules](RULES.md#navigate-the-codebase) when
  locating owners, tracing consumers across barrels or aliases, or checking the
  blast radius of a change.
- Follow the [project learnings index](.agents/memory/README.md) and
  [memory workflow](RULES.md#learn-from-mistakes) across both git-tracked and
  local agent memory before starting and before closing a task.
- Use [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md)
  when asked to stage, commit, push, or open a pull request for the current
  task's changes.
- Use [Adopt Organic AI](.agents/skills/adopt-organic-ai/SKILL.md) when adopting
  or upgrading Organic AI rules, guardrails, and skills in a target repository.
- When editing this repository's guidance, guardrails, or skills, follow
  [docs/maintenance.md](docs/maintenance.md) to keep ownership single-sourced
  and links verified.

## React projects

Follow the target project's framework, tooling, runtime, browser support, and
more specific instructions. Before changing project-wide structure, assess its
workflows, existing conventions, and deployment constraints. Use the
[architecture reference](.agents/skills/react-web-engineering/references/project-architecture.md)
to compare the options that fit and verify the chosen approach.
Follow the [tech guardrails](docs/guardrails/README.md) for
[architecture boundaries](docs/guardrails/foundations/architecture.md),
[security boundaries](docs/guardrails/foundations/security.md),
[performance defaults](docs/guardrails/foundations/performance.md),
[accessibility defaults](docs/guardrails/foundations/accessibility.md),
[UI craft defaults](docs/guardrails/foundations/ui-craft.md),
[testing defaults](docs/guardrails/foundations/testing.md),
[error-handling defaults](docs/guardrails/foundations/error-handling.md),
[routing and URL state defaults](docs/guardrails/foundations/routing-and-url-state.md),
[release and deployment defaults](docs/guardrails/foundations/release-and-deployment.md),
[internationalization (i18n) defaults](docs/guardrails/foundations/i18n.md), and
per-technology rules across React, JavaScript, TypeScript, Tailwind CSS, Lucide React,
Zustand, TanStack Query, React Hook Form, Zod, and Axios (plus optional Redux
Toolkit, RTK Query, and Storybook).

- Use [React Web Engineering](.agents/skills/react-web-engineering/SKILL.md) for
  new app setup, prototype-to-React migration, architecture decisions,
  cross-feature refactors, or dependency changes with compatibility or migration
  risk.
- Use [React UI from Image](.agents/skills/react-web-ui-from-image/SKILL.md)
  when turning a screenshot or mockup region into a reusable React component.
- Use [React Web Testing](.agents/skills/react-web-testing/SKILL.md) when
  verification requires designing coverage for a critical browser workflow,
  a hard-to-reproduce regression, or a capacity risk.
- Use [React UI Review](.agents/skills/react-web-ui-review/SKILL.md) for visual
  reviews, reference matching, or layout defects that span viewports.
- Use [React Web Accessibility](.agents/skills/react-web-accessibility/SKILL.md)
  for accessibility audits or changes to complex keyboard, focus, announcement,
  or custom widget behavior.
- Use [React Web Performance](.agents/skills/react-web-performance/SKILL.md) for
  measured performance investigations or changes with a credible risk to a
  critical loading or interaction path.
- Use [React Web Security](.agents/skills/react-web-security/SKILL.md) for
  targeted security reviews or changes to how the app enforces trust boundaries.
- Use [React Production Debugging](.agents/skills/react-web-production-debugging/SKILL.md)
  for failures in production or staging and regressions after a release.
- Use [React Release Verification](.agents/skills/react-web-release-verification/SKILL.md)
  when preparing a release, verifying a deployment, or validating deployed
  changes to CI, hosting, routing, or environment configuration.

Use TypeScript (including application code, tests, scripts, and config where
the runtime supports it) and Tailwind CSS as defaults for new React projects,
following the target repository's established conventions and lockfile when
extending an existing codebase. For setup or authorized upgrades, follow
[dependency version guidance](.agents/skills/react-web-engineering/references/dependency-versions.md).
