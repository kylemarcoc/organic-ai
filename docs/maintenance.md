# Organic AI Repository Maintenance

Source-only maintenance guide for this repository—omit when adopting Organic AI into target repositories.

## Redundancy audit-fix-verify loop

Run this loop after substantive edits to `AGENTS.md`, `RULES.md`, `README.md`, `.agents/memory/README.md`, `.agents/skills/`, or `docs/guardrails/`.

### Redundancy criteria

- **Flag genuine redundancy:**
  - Two rules or rationales inside the same file repeating the same requirement (such as `Don't` bullets re-explaining `Do` rationales).
  - A file restating rules, checklists, or tables already owned by a canonical doc instead of linking it.
  - Index or skill reference files re-enumerating sub-rules owned by linked guardrails or `RULES.md`.
- **Preserve intentional structure (avoid prose lobotomy):**
  - 1-line routing bullets and skill/guardrail catalogs in `README.md` and `AGENTS.md`.
  - Brief `Scope and ownership` cross-links and crisp 1-line `Don't` mirrors of `Do` rules.
  - Minimal reference code patterns.

### Convergence steps

1. **Audit:** Inspect all tracked `.md` files (optionally partitioned into core/skills and `docs/guardrails/`) against the criteria above.
2. **Transfer and trim:** Move any unique, orphaned details into the canonical owner first; replace duplicated blocks with concise links while preserving all file paths, inbound `#heading` anchors, and existing line endings (no mixed CRLF/LF).
3. **Loop back:** Run a fresh audit after each fix pass and repeat steps 1–2 until an audit reports **zero genuine redundancies** (stop and reassess boundaries if 3+ fix passes do not converge).

### Post-convergence checks

- Verify every relative markdown link and `#heading` anchor resolves across all `.md` files.
- Verify zero mixed CRLF/LF line endings and review `git diff --stat` before finishing.
