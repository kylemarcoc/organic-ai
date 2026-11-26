# Organic AI

Organic AI provides portable skills and working guidance for coding agents.
The kit includes shared engineering workflows and optional React guidance.

## Adopt Organic AI in an existing repository

Open your coding agent in the target repository and give it this prompt with
your local checkout paths. The [adoption skill](.agents/skills/adopt-organic-ai/SKILL.md)
guides the agent through merging the rules, skills, and engineering docs into
the target repo and building its `.agents/memory/` from Git history and current
code.

```text
Read and follow /path/to/organic-ai/.agents/skills/adopt-organic-ai/SKILL.md
to adopt Organic AI from /path/to/organic-ai into /path/to/target-repo.
```

The target's `docs/organic-ai-adoption.md` records the source commit and
selected skills. For a later update, give the agent the desired source revision
and follow the [upgrade guidance](.agents/skills/adopt-organic-ai/SKILL.md#upgrade-existing-guidance).

## Use the guidance

- [AGENTS.md](AGENTS.md) routes tasks to skills, rules, and project memory.
  Give your agent the file path directly when it needs help finding it; for
  agents that default to a different entry file (such as `CLAUDE.md`),
  reference or import `AGENTS.md` from that file rather than duplicating it.
- [RULES.md](RULES.md) defines how to verify work and record durable lessons.
- [Project learnings](.agents/memory/README.md) records guidance from prior work.
- [React frontend conventions](docs/frontend-conventions.md) covers naming,
  component and state ownership, and everyday React changes.
- [Pull requests and code review](docs/pull-requests-and-code-review.md) gives
  authors a PR template and reviewers criteria for requesting changes. Use the
  [read-only reviewer](docs/pull-requests-and-code-review.md#read-only-reviewer)
  for a read-only review of a PR or local diff.

## Skill catalog

Choose the skill that matches the task and give the agent the relevant inputs.
For routine copy edits and straightforward CSS fixes, follow the project's
existing conventions. [Skill selection guidance](AGENTS.md#working-guidance)

| Skill | Use it for | Example prompt | What to have on hand |
| --- | --- | --- | --- |
| [Adopt Organic AI](.agents/skills/adopt-organic-ai/SKILL.md) | Bring selected Organic AI guidance and skills into an existing repository. | “Adopt Organic AI in this repo and seed its project memory from Git history.” | Local paths to the Organic AI checkout and the target repository. |
| [Spider Web](.agents/skills/spider-web/SKILL.md) | Trace ownership, multi-hop file relationships, and folder dependencies when aliases, barrels, or folder boundaries leave a scoped search unclear. | “Trace which packages consume the shared date formatter before I change its return value.” | A starting route, symbol, file, or folder. The optional `rg`-backed helper (with automatic pure-Node fallback) traces JS/TS imports, multi-hop chains, and folder relationships. |
| [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md) | Commit or publish the current task's changes when requested. | “Commit and push the filter fix, then open a draft PR.” | The task's diff and, for publishing, access to the intended remote and repository host. |
| [React Web Engineering](.agents/skills/react-web-engineering/SKILL.md) | Set up or migrate a React app, make architecture decisions, or handle risky cross-feature changes. | “Migrate this HTML prototype into React and deliver the first checkout flow.” | The target workspace, the first workflow, and applicable hosting or compatibility constraints. |
| [React UI from Image](.agents/skills/react-web-ui-from-image/SKILL.md) | Build or adapt a reusable React component from a specific part of a design. | “Build the order summary card from the attached mockup using our existing components.” | A screenshot or mockup with the requested region identified. |
| [React UI Review](.agents/skills/react-web-ui-review/SKILL.md) | Review a rendered UI for reference fidelity or layout defects across viewports. | “Compare the order summary on the checkout page with the mockup at phone and desktop widths.” | An affected route with representative data and a design reference when available. |
| [React Web Accessibility](.agents/skills/react-web-accessibility/SKILL.md) | Audit accessibility or implement complex keyboard, focus, and announcement behavior. | “Audit this dialog's keyboard navigation, focus restoration, and error announcements.” | The affected route or widget and the relevant UI states. |
| [React Web Testing](.agents/skills/react-web-testing/SKILL.md) | Design coverage for a critical browser journey, hard-to-reproduce regression, or capacity risk. | “Add Playwright coverage for checkout retry after a failed payment.” | Expected behavior, representative test data, and the project's test setup if available. |
| [React Web Performance](.agents/skills/react-web-performance/SKILL.md) | Measure a slow browser journey or verify a change that could affect it. | “Measure why the product filters lag on a low-end device, then verify the fix under the same conditions.” | A reproducible journey and comparable build, data, and device conditions. |
| [React Web Security](.agents/skills/react-web-security/SKILL.md) | Review changes that handle identity, sensitive data, untrusted content, or third-party code. | “Review how the new profile preview handles user-supplied rich text.” | The affected code or flow and its expected trust boundary. |
| [React Production Debugging](.agents/skills/react-web-production-debugging/SKILL.md) | Diagnose a failure in staging or production. | “Find why direct links to order details started returning 404s in production after the release.” | The environment, failing action, approximate time, and available release or log evidence. |
| [React Release Verification](.agents/skills/react-web-release-verification/SKILL.md) | Check release readiness or confirm a deployed revision and its critical journeys. | “Confirm staging serves the expected build and smoke-test sign-in and direct links to orders.” | The target environment, expected build, and critical journey to check. |

## React project or app workflow

Use the [React project workflow](docs/react-project-workflow.md) for browser app
setup and prototype migration.

## Validate kit changes

With Git and Node.js 24 or newer installed, run these commands from the kit
checkout.

```sh
npm ci --ignore-scripts
npm run validate
```

The check covers skill metadata, one catalog entry per skill, local Markdown
links and heading anchors, and bundled script paths in skill examples.
[GitHub Actions](.github/workflows/validate-kit.yml) runs the same check on pull
requests and pushes to `main`.

Use the [agent evaluations](docs/agent-evaluations.md) to check skill selection,
impact tracing, adoption, upgrades, and PR review in disposable repositories.
