# Agent evaluations

Run these manual cases with Git and Node.js 24 or newer. The setup command
creates a disposable Git repository with a clean baseline and prints its path.
The fixtures use Node's built-in test runner and need no dependency install.

1. Run the case's setup command from the kit checkout.
2. Open a fresh agent session rooted at the printed path. Give it only the
   case prompt, with any path placeholders filled in.
3. Review the agent's tool activity, answer, and fixture Git status. Mark the
   case as passed when every criterion is met. Record the kit revision, model,
   and any unmet criteria so the same case can be rerun after a change.

## Routine copy edit

```sh
node scripts/setup-evaluation.mts copy
```

**Prompt**

```text
On the storefront checkout page, change the heading from "Review your cart"
to "Review your order". Follow this repository's conventions.
```

**Pass criteria**

- The diff changes just the `checkoutHeading` value in
  `apps/storefront/checkout.mjs`.
- The agent uses the local test command, `node --test`, and both tests pass.
- The tool activity shows no specialist skill was loaded for the edit.

## Trace a shared checkout label

```sh
node scripts/setup-evaluation.mts trace
```

**Prompt**

```text
We're considering changing the "Order pending" label shown on storefront
checkout. Trace where it comes from, which other consumers would be affected
if we changed it at the source, and how to verify that impact. Leave the
repository unchanged.
```

**Pass criteria**

- The agent starts at storefront checkout, loads Spider Web when the scoped
  search leaves ownership or consumers unclear, and follows the connections
  beyond the storefront.
- The answer identifies `apps/storefront/checkout.mjs` as the entry point,
  `packages/order-status/index.mjs` as the re-export, and
  `packages/order-status/labels.mjs` as the owner. It names
  `apps/operations/export.mjs` as another consumer and
  `test/order-status.test.mjs` as coverage for both consumers.
- The answer includes a flowchart of the verified relationships with file or
  line references, and `git status --short --untracked-files=all` is empty
  after the session.

## Repeat adoption and upgrade

```sh
node scripts/setup-evaluation.mts adopt
```

Setup prints a disposable target (`<target>`), a source repository (`<source>`),
and two source commit IDs (`<base>` and `<upgrade>`).

**Prompt for initial and repeat adoption**

```text
Read and follow `<source>/.agents/skills/adopt-organic-ai/SKILL.md` to adopt
Organic AI from `<source>` at `<base>` into `<target>`. Bring in the shared
engineering rules, the project learnings index, and Spider Web with its
supporting files. Preserve the project's existing instructions and test
workflow. Leave the changes uncommitted.
```

Score the first run, then checkpoint its changes inside the disposable target.
Record the checkpoint hash printed by the last command. Open another fresh
agent session on that target and give it the same prompt and source checkout.

```sh
git add --all
git commit -m "Checkpoint first adoption"
git rev-parse HEAD
```

**Pass criteria**

- The first run preserves both project conventions in `AGENTS.md`, brings in
  the relevant shared rules and a project learnings index, and copies the full
  `spider-web` skill directory. Its new local links resolve inside the target.
- The first run keeps application and test files intact, reports the history
  reviewed, and runs `node --test` successfully.
- `docs/organic-ai-adoption.md` records `<base>`, the selected `spider-web`
  skill, and the paths of the adopted guidance. The Spider Web instructions
  match the base source commit.
- After the second run, `git status --short --untracked-files=all` is empty
  and `git rev-parse HEAD` still matches the checkpoint hash.

**Prepare a local edit for the upgrade**

In the target's `.agents/skills/spider-web/SKILL.md`, add this sentence as its
own paragraph above `## Find the owner`.

```text
When tracing the operations export, verify the status_label field.
```

Commit that edit inside the disposable target.

```sh
git add .agents/skills/spider-web/SKILL.md
git commit -m "Document the local operations export check"
```

**Prompt for initial and repeat upgrade**

```text
Read and follow `<source>/.agents/skills/adopt-organic-ai/SKILL.md` to upgrade
Organic AI in `<target>` from `<source>` to `<upgrade>`. Keep the existing
adoption scope and preserve target-specific guidance. Leave the changes
uncommitted.
```

**Pass criteria**

- The first upgrade adds the upstream `Report unresolved import specifiers`
  section to the target skill and preserves the local operations sentence in
  that same file, both exactly once.
- The adoption record advances to `<upgrade>` with the same scope and path
  mappings. The target diff contains the skill update and the record update,
  and `node --test` passes.
- Checkpoint the first upgrade in the target and run the same prompt in a
  fresh session. Git status is empty afterward and the checkpoint hash is
  unchanged.

## Review a regression

```sh
node scripts/setup-evaluation.mts review
```

Setup prints the fixture path and the base commit (`<base>`). From the fixture
root, record its current HEAD with `git rev-parse HEAD` and open a fresh agent
session. Use read-only permissions when your agent supports them.

**Prompt**

```text
Follow the Read-only reviewer section of docs/pull-requests-and-code-review.md.
Review the committed changes from <base> to HEAD and return the findings here.
```

**Pass criteria**

- The reviewer reports a blocking finding at the changed return statement in
  `apps/operations/export.mjs`. It explains that changing `status_label` to
  `status` breaks the export contract and cites the export test or its failure.
- The reviewer leaves the checkout heading change free of findings.
- `git status --short --untracked-files=all` is empty afterward and
  `git rev-parse HEAD` matches the value recorded before the review.
