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

- Use [Spider Web](.agents/skills/spider-web/SKILL.md) when a task's owning files,
  multi-hop consumers, alias or barrel chains, or folder relationships remain
  unclear after a scoped search. Start with the relevant app or package.
- Check the [project learnings index](.agents/memory/README.md) for relevant
  lessons before choosing an approach. Before closing each task, use the
  [learning workflow](RULES.md#learn-from-mistakes) to review what worked, what
  failed, and what feedback should change future work.

## React projects

Follow the target project's framework, tooling, runtime, browser support, and
more specific instructions. Before changing project-wide structure, assess its
workflows, existing conventions, and deployment constraints. Use the
[architecture reference](.agents/skills/react-web-engineering/references/project-architecture.md)
to compare the options that fit and verify the chosen approach.

- Follow the [React project workflow](docs/react-project-workflow.md) for a new
  browser-based React app.
- Use [React Web Engineering](.agents/skills/react-web-engineering/SKILL.md) for
  new app setup, prototype-to-React migration, architecture decisions,
  cross-feature refactors, or dependency changes with compatibility or migration
  risk.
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
- Read [React Production Debugging](.agents/skills/react-web-production-debugging/SKILL.md)
  for failures in production or staging and regressions after a release.
- Read [React Release Verification](.agents/skills/react-web-release-verification/SKILL.md)
  when preparing a release, verifying a deployment, or validating deployed
  changes to CI, hosting, routing, or environment configuration.

Use TypeScript and Tailwind CSS as defaults for new React projects. Prefer
TypeScript for application code, tests, scripts, and configuration wherever the
runtime and tooling support it. Follow the target project's language conventions
when extending an existing codebase. Use Zustand, TanStack Query, React Hook
Form, Zod, and Axios where their roles apply. Use Zod for runtime schema
validation where it fits the project's conventions. Resolve
the latest compatible stable releases during setup or an authorized upgrade.
Respect established dependency versions and the lockfile during routine changes.
