# Organic AI Repository Maintenance

Source-only maintenance guide for this repository—omit when adopting Organic AI into target repositories.

## Canonical ownership hierarchy

Keep every rule single-sourced in its canonical layer and link instead of restating it elsewhere:

| Layer | Owns | Must not duplicate |
| --- | --- | --- |
| [README.md](../README.md) | Human quickstart, adoption prompt, top-level skill catalog | Guardrail bodies, detailed engineering or memory rules |
| [AGENTS.md](../AGENTS.md) | Agent entry point, skill-selection policy, React adoption pointer | Full rules from `RULES.md`, guardrail tables, or skill internals |
| [RULES.md](../RULES.md) | Universal engineering rules, verification & testing catalog, memory trigger | Memory write-gate details, library-specific guardrails, skill workflows |
| [.agents/memory/README.md](../.agents/memory/README.md) | Memory read/trust rules, 4-check write gate, entry format, topic index | Universal code rules or inline topic entries |
| [docs/guardrails/README.md](guardrails/README.md) | Guardrail catalog (`foundations/`, `react-libraries/`, `framework-agnostic/`), state/data single-owner table | Rule checklists from topic guardrails or skill procedures |
| `docs/guardrails/<category>/<topic>.md` | Canonical declarative `Do` / `Don't` rules, exceptions, minimal patterns | Procedural agent workflows owned by skills |
| `.agents/skills/<skill>/SKILL.md` & `references/` | Procedural workflows, decision trees, execution & verification steps | Declarative rules already owned by `RULES.md` or guardrails |

## Redundancy audit-fix-verify loop

Run this loop after substantive edits to `AGENTS.md`, `RULES.md`, `README.md`, `.agents/memory/README.md`, `.agents/skills/`, or `docs/guardrails/`. Never claim convergence from memory alone.

### Redundancy criteria

- **Flag genuine redundancy and drift (must fix):**
  - **Rule drift & contradictions (highest priority):** Near-duplicate rules whose defaults, version qualifications, exceptions, or terminology disagree across sections or files.
  - **Intra-file duplication:** Two rules, checklists, tables, or rationales inside the same file repeating the same requirement (such as `Don't` bullets re-explaining `Do` rationales).
  - **Cross-file restatement:** A file restating rules, checklists, or tables already owned by a canonical doc instead of linking it.
  - **Index or skill bloat:** Index or skill reference files re-enumerating sub-rules owned by linked guardrails or `RULES.md`.
- **Preserve intentional structure (anti-lobotomy):**
  - 1-line routing bullets and skill/guardrail catalogs in `README.md`, `AGENTS.md`, and `docs/guardrails/README.md`.
  - Brief `Scope and ownership` cross-links and crisp 1-line `Don't` mirrors of `Do` rules.
  - Minimal reference code patterns, skill-specific procedural workflows, decision trees, and verification steps.

### Mandatory audit seams

Inspect files pairwise across all 5 high-overlap seams rather than skimming linearly:

1. **Root co-loaded seam:** `AGENTS.md` ↔ `RULES.md` ↔ `README.md` ↔ `.agents/memory/README.md`.
2. **Guardrail ↔ Primary Skill / `references/` seam:** Every row in [Technology guardrails](guardrails/README.md#technology-guardrails) compared against its paired primary skill and `references/`.
3. **Guardrail ↔ Guardrail cross-cutting seam:** High-overlap clusters (`javascript` / `typescript` / `architecture` / `error-handling`; `accessibility` / `ui-craft` / `tailwind-css` / `lucide-react` / `i18n`; `storybook` / `testing` / `ui-craft` / `accessibility` / `architecture`; `error-handling` / `axios` / `tanstack-query` / `react`; `routing-and-url-state` / `security` / `release-and-deployment` / `i18n`; `zustand` / `redux-toolkit`; `tanstack-query` / `rtk-query`).
4. **Intra-file seam:** `Do` vs. `Don't` rationales, summary vs. detail blocks, and repeated checklists or tables within each file.
5. **Adoption & selective-stack slice seam:** `.agents/skills/adopt-organic-ai/SKILL.md` exclusion of `docs/maintenance.md` and selective-stack slicing without leaving dangling links or copied greenfield defaults.

### Evidence and finding format

- **Coverage accounting (required):** List every inspected file or partition and confirm all 5 mandatory seams were checked. An audit reporting "zero redundancies" without coverage accounting is invalid.
- **Per-finding record:** Log every candidate finding with:
  - **Pair:** `fileA:line` + verbatim quote (`>= 15` chars) ↔ `fileB:line` + verbatim quote (`>= 15` chars) (two line ranges within one file for `intra-file`).
  - **Class:** `intra-file` | `cross-file` | `index-bloat` | `drift/contradiction`.
  - **Canonical owner:** Target `file#anchor` per [Canonical ownership hierarchy](#canonical-ownership-hierarchy).
  - **Resolution:** Unique nuance transferred (if any) + concise link replacement.

### Convergence steps

1. **Mechanical pre-scan:** Run a read-only scan across tracked `.md` files for duplicate bullet/heading overlap, relative link and `#heading` anchor resolution, catalog parity, and line endings before semantic review.
2. **Semantic seam audit:** Read every file across the 5 mandatory seams directly from disk and log all findings using the [Evidence and finding format](#evidence-and-finding-format).
3. **Transfer, trim, and account (anti-lobotomy):** Reconcile `drift/contradiction` findings first. Move any unique constraints, exceptions, or version qualifications into the canonical owner before trimming. Replace duplicated blocks with concise links while preserving file paths, inbound `#heading` anchors, `##` headings, and existing file line endings. Verify in `git diff` that every removed substantive rule maps either to an existing `canonical#anchor` or to a transferred addition in the same diff.
4. **Independent fresh verification pass:** Re-read modified files and seam neighbors directly from disk—preferring a clean-context read-only subagent or partitioned blind sweep—and repeat steps 1–4 until an audit reports **zero genuine redundancies and zero drifts** (stop and reassess ownership boundaries if 3+ fix passes do not converge).

### Post-convergence checks

All exit gates must pass on the final working tree before finishing:

- **Links & anchors:** Programmatically verify 100% of relative Markdown links (including multi-line and reference-style links) and GitHub-slugified `#heading` anchors resolve across all tracked `.md` files.
- **Catalog & inventory parity:** Confirm `README.md`, `AGENTS.md`, and `docs/guardrails/README.md` match the skill and guardrail files on disk with zero stale or missing entries.
- **Transfer & anti-lobotomy accounting:** Confirm in `git diff` that zero substantive rules, exceptions, version qualifiers, or `##` headings were silently dropped.
- **Hygiene & adoption isolation:** Confirm zero mixed CRLF/LF line endings, preserved existing EOLs, `docs/maintenance.md` exclusion preserved in `.agents/skills/adopt-organic-ai/SKILL.md`, and `git status --short` / `git diff --stat` show only intended pure-Markdown changes.

## Adoption compatibility

When a change renames, removes, or consolidates an adoptable skill or guardrail,
exercise the upgrade in a disposable Git repository that adopted the affected
guidance at the previous source revision. Use the [adoption upgrade workflow](../.agents/skills/adopt-organic-ai/SKILL.md#upgrade-existing-guidance)
and verify the expected additions and removals and the preservation of local
guidance. Check links, anchors, and mappings after the adoption record is
written. Commit the verified result in the fixture, repeat adoption with the
same revision and scope, and confirm `git status --porcelain` is empty.

### Release verification consolidation fixture

1. Create a disposable React repository with an `AGENTS.md` instruction that
   release approvals require a second reviewer. Adopt only the
   `react-web-release-verification` skill at source commit
   `0fcef579f1d61e38c0c3131e0e692675648ab2f9`, using `engineering/skills/`
   as the target skill root. Keep the link to the adopted skill in `AGENTS.md`
   and commit the baseline with its adoption record. Include only the shared
   guidance required by adoption and prune links to omitted guidance.
2. Upgrade to `8dcbe29` with the same scope. Confirm
   `engineering/skills/react-web-production-debugging/SKILL.md` exists, the
   old skill directory is retired, and the local release approval rule is
   preserved. Confirm the target's link reaches the replacement and the
   adoption record points to the new source revision and skill mapping.
