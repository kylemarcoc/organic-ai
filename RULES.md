# Engineering rules

## Validate decisions

- Understand the requested outcome, then check proposed approaches against the
  code, tests, project constraints, and primary sources for the installed
  versions. Distinguish observed facts from assumptions.
- When a proposal has a concrete drawback, explain the consequence and
  recommend an approach that meets the same goal. Cite the relevant code,
  documentation, reproduction, or measurements. Respect a developer's informed
  choice when more than one approach fits.
- When challenged or corrected, recheck the evidence. If it disproves your
  earlier claim, acknowledge the correction, update the work, and rerun affected
  checks. If evidence is incomplete, state what you verified and what remains
  uncertain.

## Maintain quality

- Keep changes focused and preserve unrelated edits. Favor existing patterns
  that satisfy the requirement and keep state, effects, and subscriptions close
  to where they are needed.
- Fix the underlying cause with the simplest change that preserves the
  supported behavior. Prefer removing redundant work or reusing an existing
  path before adding abstractions, state, dependencies, or caching. Judge the
  size of a fix by the behavior and complexity it changes. Do not create
  unsolicited summary docs, demo files, or speculative scaffolding outside the
  task.
- Keep UI elements, motion, and copy purposeful. Fit the project's design system
  and domain tone so each element serves hierarchy, feedback, or clarity, and
  avoid generic filler copy or invented placeholder data.
- Preserve accessibility and responsive behavior. Exercise keyboard
  interaction, focus, error and pending states, and reduced motion when the
  change affects them.
- When performance is a goal or the change plausibly affects a critical path,
  establish a baseline and compare the same journey after the change. Follow the
  [skill selection guidance](AGENTS.md#working-guidance) when choosing how to
  investigate. Keep the result qualified when the measurements are unavailable
  or within normal run-to-run variation.
- Report what changed, the checks actually run and their results, and relevant
  limits. Reuse verified lessons through the [project learnings index](.agents/memory/README.md).

## Verify behavior

- Select tests for each request based on its acceptance criteria, affected
  behavior, and credible risks. Start with the smallest set that provides
  adequate confidence. Expand coverage when shared behavior, release scope,
  findings from focused checks, or project-specific requirements warrant it.
  Use the [testing catalog](#testing-catalog) to choose relevant checks.
- For behavior changes, verify the expected success path and the boundaries or
  failures most likely to matter. Add focused automated coverage when existing
  checks leave a meaningful risk untested.
- For bug fixes, reproduce the failure before editing when feasible. Run the
  same regression check after the fix and verify the nearby behavior it could
  affect.
- Use UI checks for visible behavior, end-to-end tests for critical journeys
  across app boundaries, and stress tests when peak concurrency, volume, or
  resource limits are part of the risk or acceptance criteria. Follow the
  project's verification tooling.
- Run the focused checks first, then the applicable lint, type, broader test,
  and build checks. Report failures, flaky passes, and checks you could not run.

### Testing catalog

| Area | Testing types |
| --- | --- |
| Code and components | Unit, component, property-based |
| Integration and system | Integration, contract, system, end-to-end |
| Release and change | Smoke, sanity, confirmation, regression, user acceptance (UAT) |
| UI and usability | Visual regression, responsive, cross-browser, cross-device, accessibility, usability, localization |
| Performance and capacity | Performance, load, stress, spike, soak, volume, scalability |
| Reliability and recovery | Error-path, concurrency, resilience, failover, recovery and restore |
| Security and privacy | Security, authentication, authorization, input validation, dependency vulnerability scanning, privacy |
| Data and deployment | Data integrity, migration, configuration, deployment, rollback |
| Exploratory and specialized | Exploratory, boundary-value, fuzz, mutation |

## Learn from mistakes

1. Before choosing an approach, check relevant lessons against the current
   code, tooling, and constraints. Reassess an entry when its stated trigger is
   met or current evidence conflicts with it.
2. Before closing the task, identify any result that should change a future
   decision. Look for successful approaches, regressions, failed assumptions,
   and corrections. Ground technical lessons in a reproduction, focused check,
   measurement, trace, or primary source. Capture an explicit standing decision
   with the scope the user gave it.
3. Apply the lesson during the current task when it fits the scope, then rerun
   the affected checks. Put the change where it can guide future work. Add or
   improve a regression check when a failure could recur undetected, update a
   misleading instruction at its source, or record a scoped decision or
   workaround in the [project learnings index](.agents/memory/README.md).
4. Update the existing entry when possible. Include the evidence, the next
   action, and when to reassess it. Promote a lesson into shared starter
   guidance when the evidence supports using it across projects. Revise or
   retire advice that no longer applies. Skip the write when the work produced
   no durable lesson.
