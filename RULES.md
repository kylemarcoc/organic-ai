# Engineering rules

## Validate decisions

- Verify proposed approaches against live code, tests, constraints, and primary docs for installed versions; separate observed facts from assumptions.
- Before drafting/editing an implementation plan or modifying code/config, read every applicable active guardrail in `docs/guardrails/` (respecting `.agents/rules.json` exclusions) and `.agents/memory/README.md`. List the guardrail docs consulted in implementation plans.
- When a proposal has a concrete drawback, cite the evidence (code, docs, reproduction, or measurements) and recommend an alternative; respect informed developer choices when multiple options fit.
- When challenged or corrected, recheck the evidence; if it disproves your claim, acknowledge it, update the work, and rerun affected checks. State clearly what remains unverified.

## Navigate the codebase

- Inspect top-level docs, manifests, configs, and entry points (`README.md`, `package.json`, `tsconfig.json`, routing, build config) before broad searches so aliases, package boundaries, and ignored directories are clear.
- Search via built-in file/text search or LSP/IDE tools anchored on stable tokens (routes, error codes, type names, exact import paths) rather than generic names like `index` or `utils`.
- Follow indirection explicitly across barrel re-exports, path aliases, package boundaries, and convention/dynamic entry points (routing, config, fixtures).
- Use typechecker diagnostics (`tsc --noEmit`) and focused tests—not text search alone—to confirm the blast radius of signature, export, or type changes.

## Maintain quality

- Keep changes focused and preserve unrelated edits. Keep state, effects, and subscriptions close to their consumers.
- Fix root causes with the simplest change preserving supported behavior; remove redundant work or reuse existing paths before adding abstractions, state, dependencies, or caching. Never create unsolicited summary docs, demos, or speculative scaffolding.
- Keep control flow shallow (guard clauses, early returns), avoid hidden side effects or boolean-flag sprawl in shared helpers, and delete dead or commented-out code. Reserve comments for non-obvious invariants, tradeoffs, or workarounds.
- Surface failures explicitly—no empty `catch` blocks or silent parse/I/O/validation fallbacks; preserve underlying causes without leaking secrets or internal details across trust boundaries.
- Keep UI elements, motion, and copy purposeful to the domain (no generic filler or placeholder data), and preserve accessibility and responsive behavior (keyboard, focus, error/pending states, reduced motion).
- For performance goals or critical-path changes, baseline and re-measure the same journey ([skill selection](AGENTS.md#working-guidance)); qualify results when measurements are unavailable or noisy.
- Summarize changes, scope limits, and remaining risks. After substantive work, include at most one brief, concrete follow-up recommendation grounded in observed evidence (skip on simple turns).

## Verify behavior

- Select the smallest test set that covers acceptance criteria, affected behavior, and credible risks, expanding when shared behavior or release scope warrants it ([testing catalog](#testing-catalog)).
- For behavior changes, test the success path and key boundaries/failures; add focused automated coverage for meaningful untested risks.
- For bug fixes, reproduce first when feasible, then rerun the regression check and nearby affected behavior.
- Use UI checks for visible behavior, E2E for critical cross-boundary journeys, and load/stress checks when concurrency or limits are in scope.
- Run focused checks first, then applicable lint, type, broader test, and build checks; report failures, flakes, and skipped checks.

### Testing catalog

| Area | Checks |
| --- | --- |
| Logic & UI | Unit, component, property/boundary, visual/responsive, accessibility, localization |
| System & release | Integration, contract, E2E, smoke/sanity, regression, UAT |
| Performance & resilience | Load, stress, spike/soak, concurrency, error-path, failover/recovery |
| Security & data | Authn/authz, input validation, dependency audit, privacy, migration/rollback |
| Exploratory | Exploratory, fuzz, mutation |

## Learn from mistakes

Apply [project learnings](.agents/memory/README.md) rules across `.agents/memory/` and local agent memory:

1. Before choosing an approach, consult `.agents/memory/README.md` (and relevant local memory) per [Read and trust rules](.agents/memory/README.md#read-and-trust-rules).
2. Reconcile or retire stale entries immediately when live evidence conflicts or `Reassess when` fires.
3. Before closing, encode durable fixes in code, tests, or canonical docs first; record remaining lessons only if they pass the [Write gate and boundaries](.agents/memory/README.md#write-gate-and-boundaries).
