# React project starter

This starter provides a shared setup workflow for browser-based React apps.
[AGENTS.md](AGENTS.md) is the entry point for Codex. [RULES.md](RULES.md)
defines engineering and validation expectations.

The starter improves through the work done with it. Use the
[learning workflow](RULES.md#learn-from-mistakes) to carry verified findings
forward into checks, guidance, and the [project learnings](.auto-memory/README.md).

## Codex Workshop

The Codex Workshop is a React desktop app that sends prompts to the local
Codex SDK through Electron. It is temporarily stored in
`C:\Proj\apps-backup\skill-workshop`. See `README.md` in that folder for setup
instructions.

## Adopt Organic AI in an existing repository

Open Codex in the target repository and give it this prompt with your local
checkout paths. The [adoption skill](.agents/skills/adopt-organic-ai/SKILL.md)
guides the agent through merging the rules, selecting skills, and building the
target repo's `.auto-memory/` from lessons verified against its Git history
and current code.

```text
Read and follow /path/to/organic-ai/.agents/skills/adopt-organic-ai/SKILL.md
to adopt Organic AI from /path/to/organic-ai into /path/to/target-repo.
```

## New project or app workflow

### 1. Define the first deliverable

If the app starts from a prototype, standalone HTML template, or design handoff
from Figma or a similar tool, use the
[prototype migration workflow](.agents/skills/react-web-engineering/references/prototype-migration.md)
to identify the first journey and the requirements that drive its architecture.

Record the app's name and target directory, who will use it, the first route or
workflow to deliver, and what users must be able to do. Identify any hosting,
browser, API, authentication, and data requirements that affect setup. State
assumptions that affect a decision and can be revised later.

### 2. Choose where and how it runs

- **New repository.** Use this workflow as the setup guide. Bring over
  `AGENTS.md`, `RULES.md`, and the referenced `.agents/skills/` directories if
  adopting the Codex guidance. Keep their relative paths intact. Retain this
  workflow in the new README or move it and update the link in `AGENTS.md`.
  Start `.auto-memory/README.md` with its recording instructions and an empty
  topic list.
- **New app in an existing repository.** Read the applicable `AGENTS.md` files
  and inspect a comparable app, the workspace config, manifests, lockfile,
  checks, and deployment setup. Use the host project's conventions for app
  location, workspace registration, tooling, and CI. Add app-specific guidance
  where it differs from what the workspace already documents.

Use React, TypeScript, and Tailwind CSS as defaults for a new project. Prefer
`.ts` for code without JSX and `.tsx` for code with JSX, including tests.
Use TypeScript for scripts and configuration where supported. Verify the framework,
rendering model, and layout against the first workflow and its hosting
requirements. Record the chosen architecture and the requirement that drove it
in the target project's documentation. [Project architecture](.agents/skills/react-web-engineering/references/project-architecture.md)

### 3. Scaffold a reproducible baseline

- Set the supported runtime and package manager. Keep the workspace lockfile
  authoritative for an existing repository. Resolve the latest compatible
  stable versions for new dependencies and save the resulting lockfile.
  [Dependency versions](.agents/skills/react-web-engineering/references/dependency-versions.md)
- Establish a development entry point and production build. Configure linting
  and the relevant test checks. Enable TypeScript strict mode and add a
  type-check command for new TypeScript apps. In a workspace, wire the app into
  the existing check and build commands as needed.
- Use Playwright for end-to-end coverage of the first critical browser journey
  in a new project. In an existing workspace, use its established browser-test
  setup. Document how to run the journey and prepare its test data.
  [React Web Testing](.agents/skills/react-web-testing/SKILL.md)
- Document the prerequisites, working directory, install, start, check, and
  build commands in the target app's README. List required environment variables
  and provide safe placeholders when configuration is needed.

### 4. Deliver the first workflow

Replace scaffold demo content with the first agreed route or user workflow.
Verify it through the app's normal entry point. Exercise direct navigation,
keyboard use, responsive layouts, and loading, empty, error, and recovery states
where relevant. Add focused coverage when a meaningful regression would
otherwise go undetected. [Engineering rules](RULES.md#verify-behavior)

Give state, remote data, forms, and HTTP requests a clear owner. Add shared
libraries such as Zustand, TanStack Query, React Hook Form, Zod, or Axios when
the workflow needs their capabilities and the project's conventions support
them. Use Zod for runtime schema validation, such as validating form inputs.
[State, requests, and forms](.agents/skills/react-web-engineering/references/state-requests-and-forms.md)

### 5. Verify and hand off

- Verify the documented install from the lockfile, start the app, and exercise
  the first workflow. Run the applicable lint, type, test, and production build
  checks from the documented directory. Verify workspace checks include the app
  where those checks are configured.
- Deliver the scaffold, first workflow, lockfile changes, and setup instructions
  together. Report the checks that ran, their results, and anything that still
  needs verification, such as a check that requires a service unavailable
  locally. Record a verified lesson when it would change a future decision.
  [Engineering rules](RULES.md) and [Project learnings](.auto-memory/README.md)
