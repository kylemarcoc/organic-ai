---
name: react-web-production-debugging
description: Verify React releases and diagnose failures in staging or production. Use for release readiness, deployed smoke checks, deployed CI, hosting, routing, or configuration changes, and live regressions.
---

# React Production Debugging and Release Verification

For planned release checks, start with [Identify the release](#identify-the-release).
For a known failure, start with [Establish the failing environment](#establish-the-failing-environment).
Follow the app's runbook and obtain authorization before changing live
deployments, caches, flags, or data. Use staging or authorized test data for
workflows that write state, with a test account if the workflow requires one.

## Identify the release

- Check the release runbook, CI workflow, and hosting configuration. Identify the target environment and URL, expected commit or build, critical browser journey, and any checks specific to the change.
- Match the successful CI run and artifact to the deployment record. Confirm the serving revision using build metadata or hosting traffic assignment when available. CI status and URL reachability alone leave the serving revision unverified.

## Check the deployed app

- Use the target URL and the app's smoke suite or a browser. In a fresh session, exercise the critical journey and load and reload a representative nested route directly. Check that the route renders and that required assets and API requests succeed. If caching or a service worker changed, also check a session that loaded the previous build.
- Verify the changed behavior on the deployed origin. For example, exercise an affected sign-in redirect or check that a changed public build-time setting reaches the browser.
- If a check fails, record the expected and observed behavior along with the [failure context](#establish-the-failing-environment). Continue to diagnosis when it is in scope.

## Report readiness

- Report the expected and observed release, passed and failed checks, and gaps in access or evidence. Before deployment, mark live checks as pending and identify what to verify once the release serves traffic.
- Identify the last-known-good release from deployment history and note relevant rollback constraints, such as incompatible migrations.

## Establish the failing environment

- Capture the affected route and user action, environment, timestamp with timezone, and known scope. Identify the serving revision from build metadata when available. Use the hosting dashboard or CI records to establish deployment context and compare with the last-known-good release.
- Locate the app's runbook, CI deployment configuration, hosting logs, and browser error reporting. Use available sanitized evidence when access is limited and identify which correlation remains unverified.
- Start with read-only evidence and safe reproduction. Redact credentials and personal data from shared logs and browser captures.

## Trace the first failure

Follow the failing browser action through the console and network panel. Correlate browser events with logs using the release, timestamp, route, and request ID where available. Match source maps to the deployed artifact before relying on original stack frames.

- **Blank page or failed lazy route.** Check whether the loaded HTML references assets that the host still serves. Compare the failing session with a fresh session before clearing its cache so stale HTML or service worker state remains observable.
- **Hydration or first-render error.** Compare the server response with the first client render for the same request context. Check release alignment, build-time settings, and render inputs where the mismatch occurs.
- **Failed API action.** Inspect the first failing response and trace it through the application and upstream logs. Compare request origin, session state, and the API contract before changing the React caller.
- **Direct navigation fails.** Compare an in-app transition with a direct request to the same route. Inspect hosting rewrites, base paths, and server route handling at the boundary where responses diverge.

## Verify and report

- Reproduce the original workflow with the production build or in staging. Match relevant deployment conditions, such as a previously cached page, direct navigation, or an authenticated session. Use [React Web Testing](../react-web-testing/SKILL.md) for regression coverage and [React Web Performance](../react-web-performance/SKILL.md) when the symptom is a slowdown.
- Repeat the reproduction after the fix and check the nearest affected workflow. If production verification is authorized, confirm the intended release is serving traffic and check the original symptom or error signal there.
- Report the affected release and workflow, the evidence supporting the cause, the fix or mitigation, and where it was verified. Mark remaining hypotheses and missing evidence explicitly.

For preventive rules, see [Release and Deployment](../../../docs/guardrails/foundations/release-and-deployment.md), [Routing and URL State](../../../docs/guardrails/foundations/routing-and-url-state.md), and [Error Handling](../../../docs/guardrails/foundations/error-handling.md).
