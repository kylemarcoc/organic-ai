# Organic AI Repository Maintenance

Source-only maintenance guide for this repository—omit when adopting Organic AI into target repositories.

## Canonical ownership hierarchy

Keep every rule single-sourced in its canonical layer and link instead of restating it elsewhere:

| Layer | Owns | Must not duplicate |
| --- | --- | --- |
| [README.md](../../README.md) | Human quickstart, adoption prompt, top-level skill catalog | Guardrail bodies, detailed engineering or memory rules |
| [AGENTS.md](../../AGENTS.md) | Agent entry point, skill-selection policy, React adoption pointer | Full rules from `RULES.md`, guardrail tables, or skill internals |
| [RULES.md](../../RULES.md) | Universal engineering rules, verification & testing catalog, memory trigger | Memory write-gate details, library-specific guardrails, skill workflows |
| [.agents/memory/README.md](../../.agents/memory/README.md) | Memory read/trust rules, 4-check write gate, entry format, topic index | Universal code rules or inline topic entries |
| [docs/guardrails/README.md](../guardrails/README.md) | Guardrail catalog (`shared/`, `frontend/{engineering,design,libraries}/`, `product/`), Feature-First default-path routing column, state/data single-owner table | Rule checklists from topic guardrails or skill procedures |
| `docs/guardrails/<scope>/<topic>.md` | Canonical declarative `Do` / `Don't` rules, exceptions, minimal patterns | Procedural agent workflows owned by skills |
| `.agents/skills/<skill>/SKILL.md` & `references/` | Procedural workflows, decision trees, execution & verification steps | Declarative rules already owned by `RULES.md` or guardrails |
| `.agents/agents/<agent>.md` | Bounded subagent role, tool boundary, review/execution contract, output format | Declarative rules already owned by `RULES.md` or guardrails, or multi-step skill workflows |
| `.agents/hooks.json` & `.agents/hooks/` | Deterministic Antigravity lifecycle hooks (e.g., pre-plan/pre-edit guardrail read gate) | Declarative guardrail rules or hardcoded exclusions outside `.agents/rules.json` |

## Redundancy audit-fix-verify loop

Run this loop after substantive edits to `AGENTS.md`, `RULES.md`, `README.md`, `.agents/memory/README.md`, `.agents/skills/`, `.agents/agents/`, or `docs/guardrails/`. Never claim convergence from memory alone.

### Redundancy criteria

- **Flag genuine redundancy and drift (must fix):**
  - **Rule drift & contradictions (highest priority):** Near-duplicate rules whose defaults, version qualifications, exceptions, or terminology disagree across sections or files.
  - **Intra-file duplication:** Two rules, checklists, tables, or rationales inside the same file repeating the same requirement (such as `Don't` bullets re-explaining `Do` rationales, or `Scope and ownership` and `Verification and references` repeating the same sibling-link list).
  - **Cross-file restatement:** A file restating rules, checklists, or tables already owned by a canonical doc instead of linking it.
  - **Index or skill bloat:** Index or skill reference files re-enumerating sub-rules owned by linked guardrails or `RULES.md`.
  - **Token & snippet bloat:** Guardrail docs exceeding Antigravity's `24 KB` per-file rule cap (target `<= 14 KB` / `~700–1,600` tokens for standard guardrails; `<= 3,500` tokens for `architecture.md`), run-on multi-sentence bullets, or generic CRUD/JSX boilerplate in `Minimal patterns`.
- **Preserve intentional structure (anti-lobotomy):**
  - 1-line routing bullets and skill/guardrail catalogs in `README.md`, `AGENTS.md`, and `docs/guardrails/README.md`.
  - Brief 1–2 line `Adjacent:` cross-links in `Scope and ownership` and crisp 1-line `Don't` prohibitions that add distinct anti-pattern or deprecated-API signal.
  - Compact (~10–30 line) `Minimal patterns` strictly for non-obvious, version-specific, or high-slippage APIs, plus skill-specific procedural workflows, decision trees, and verification steps.

### Mandatory audit seams

Inspect files pairwise across all 4 high-overlap seams rather than skimming linearly:

1. **Root co-loaded seam:** `AGENTS.md` ↔ `RULES.md` ↔ `README.md` ↔ `.agents/memory/README.md`.
2. **Guardrail ↔ Skill & Subagent seam:** [Technology guardrails](../guardrails/README.md#technology-guardrails), `.agents/skills/`, and `.agents/agents/` compared for overlapping rules or stale cross-links.
3. **Guardrail ↔ Guardrail cross-cutting seam:** High-overlap clusters (`javascript` / `typescript` / `architecture` / `error-handling`; `accessibility` / `ui-craft` / `tailwind-css` / `lucide-react` / `base-ui` / `motion` / `i18n`; `storybook` / `testing` / `ui-craft` / `accessibility` / `architecture`; `performance` / `accessibility` / `testing` / `tanstack-query` / `tanstack-table` / `tanstack-virtual` / `motion`; `error-handling` / `axios` / `tanstack-query` / `react`; `routing-and-url-state` / `react-router` / `tanstack-router` / `security` / `release-and-deployment` / `i18n` / `seo-and-analytics`; `payments-and-billing` / `security` / `i18n` / `error-handling` / `tanstack-query` / `rtk-query` / `performance`; `zustand` / `redux-toolkit`; `tanstack-query` / `rtk-query`; `react-hook-form` / `base-ui`).
4. **Intra-file seam:** `Do` vs. `Don't` rationales, summary vs. detail blocks, and repeated checklists or tables within each file.

### Evidence and finding format

- **Coverage accounting (required):** List every inspected file or partition and confirm all 4 mandatory seams were checked. An audit reporting "zero redundancies" without coverage accounting is invalid.
- **Per-finding record:** Log every candidate finding with:
  - **Pair:** `fileA:line` + verbatim quote (`>= 15` chars) ↔ `fileB:line` + verbatim quote (`>= 15` chars) (two line ranges within one file for `intra-file`).
  - **Class:** `intra-file` | `cross-file` | `index-bloat` | `drift/contradiction`.
  - **Canonical owner:** Target `file#anchor` per [Canonical ownership hierarchy](#canonical-ownership-hierarchy).
  - **Resolution:** Unique nuance transferred (if any) + concise link replacement.

### Convergence steps

1. **Mechanical pre-scan:** Run a read-only scan across tracked `.md` files for duplicate bullet/heading overlap, relative link and `#heading` anchor resolution, catalog parity, and line endings before semantic review.
2. **Semantic seam audit:** Read every file across the 4 mandatory seams directly from disk and log all findings using the [Evidence and finding format](#evidence-and-finding-format).
3. **Transfer, trim, and account (anti-lobotomy):** Reconcile `drift/contradiction` findings first. Move any unique constraints, exceptions, or version qualifications into the canonical owner before trimming. Replace duplicated blocks with concise links while preserving file paths, inbound `#heading` anchors, `##` headings, and existing file line endings. Verify in `git diff` that every removed substantive rule maps either to an existing `canonical#anchor` or to a transferred addition in the same diff.
4. **Independent fresh verification pass:** Re-read modified files and seam neighbors directly from disk—preferring a clean-context read-only subagent or partitioned blind sweep—and repeat steps 1–4 until an audit reports **zero genuine redundancies and zero drifts** (stop and reassess ownership boundaries if 3+ fix passes do not converge).

### Post-convergence checks

All exit gates must pass on the final working tree before finishing:

- **Links & anchors:** Programmatically verify 100% of relative Markdown links (including multi-line and reference-style links) and GitHub-slugified `#heading` anchors resolve across all tracked `.md` files.
- **Catalog, hook & budget parity:** Confirm `README.md`, `AGENTS.md`, `docs/guardrails/README.md`, `.agents/rules.json`, and `.agents/hooks/guardrail-gate.mjs` match the skill, subagent, and guardrail files on disk with zero stale or missing entries, and confirm every guardrail doc stays safely under Antigravity's `24 KB` per-file rule cap (`<= 16 KB` ceiling).
- **Transfer & anti-lobotomy accounting:** Confirm in `git diff` that zero substantive rules, exceptions, version qualifiers, or `##` headings were silently dropped.
- **Hygiene:** Confirm zero mixed CRLF/LF line endings, preserved existing EOLs, `docs/internal/maintenance.md` exclusion preserved in `.agents/skills/adopt-organic-ai/SKILL.md` and `.agents/skills/create-react-app/SKILL.md`, valid JSON in `.agents/*.json`, and `git status --short` / `git diff --stat` show only intended guidance, guardrail, and hook changes.
