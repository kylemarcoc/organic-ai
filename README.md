# Organic AI

Organic AI provides skills and working guidance for coding agents, with
workflows for tracing changes and working on browser-based React projects.

## Adopt Organic AI in an existing repository

Open Codex in the target repository and give it this prompt with your local
checkout paths. The [adoption skill](.agents/skills/adopt-organic-ai/SKILL.md)
guides the agent through merging the rules, skills, and engineering docs into
the target repo and building its `.auto-memory/` from Git history and current
code.

```text
Read and follow /path/to/organic-ai/.agents/skills/adopt-organic-ai/SKILL.md
to adopt Organic AI from /path/to/organic-ai into /path/to/target-repo.
```

## Use the guidance

- [AGENTS.md](AGENTS.md) routes tasks to skills and tools.
- [RULES.md](RULES.md) defines how to verify work and record durable lessons.
- [Project learnings](.auto-memory/README.md) records guidance from prior work.
- [Spider Web](.agents/skills/spider-web/SKILL.md) documents the tracing workflow.
- [Frontend conventions](docs/frontend-conventions.md) covers naming, component
  and state ownership, and everyday React changes.
- [Pull requests and code review](docs/pull-requests-and-code-review.md) gives
  authors a PR template and reviewers criteria for requesting changes.

## New project or app workflow

Use the [React project workflow](docs/react-project-workflow.md) for browser app
setup and prototype migration.
