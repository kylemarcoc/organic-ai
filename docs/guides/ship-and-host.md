# 2026 Post-Implementation Ship & Host Guide

Standalone human reference for taking an implemented application from **code complete** to **production, observability, and Day-2 operations** across web apps, containerized backends/microservices, mobile apps, and desktop apps.

This guide focuses on operational flow and infrastructure defaults. Declarative code, HTTP caching, security, testing, SEO, and billing rules remain single-sourced in [RULES.md](../../RULES.md) and [Tech Guardrails](../guardrails/README.md).

## End-to-end delivery flow

```mermaid
flowchart LR
  A["1. Pre-Ship Gate"] --> B["2. Hosting Defaults"]
  B --> C["3. Env & OIDC Secrets"]
  C --> D["4. CI/CD & Migrations"]
  D --> E["5. DNS, TLS & Edge"]
  E --> F["6. Observability & SLOs"]
  F --> G["7. Progressive Rollout & Smoke"]
  G --> H["8. Day-2 Ops & Cost Control"]
```

---

## 1. Pre-ship readiness and supply-chain gate

Before provisioning hosting or cutting a release, verify the build and its supply chain locally and in CI:

- **Code & behavior verification:** Run your project's typecheck, lint, cycle check, unit/integration/E2E/a11y tests, and production bundle check per [Verify behavior](../../RULES.md#verify-behavior), [Testing](../guardrails/frontend/engineering/testing.md#guardrails), [Accessibility](../guardrails/frontend/design/accessibility.md#guardrails), and [Performance](../guardrails/frontend/engineering/performance.md#guardrails).
- **Supply-chain & secret hygiene:**
  - Run dependency vulnerability audits (`pnpm audit` / `npm audit` or OSV-Scanner) and confirm a single committed lockfile.
  - Run secret scanning (`gitleaks` or GitHub Secret Scanning) across the commit history before pushing public or shared repos.
  - For containers and desktop binaries, generate an SBOM and sign release artifacts (Sigstore `cosign` / SLSA provenance).
- **Release metadata & source maps:** Stamp every build with a traceable release SHA/version and keep production source maps off public static paths per [Release & Deployment](../guardrails/frontend/engineering/release-and-deployment.md#guardrails).
- **Security baseline:** Verify CSP, CORS, cookie/session boundaries, and redirect validation per [Security](../guardrails/frontend/engineering/security.md#guardrails).

---

## 2. 2026 hosting and infrastructure defaults

Avoid decision paralysis and vendor-catalog churn by starting from one battle-tested default and switching only when a concrete constraint (egress cost, compliance, or native distribution) demands it.

### Senior developer default (full-stack managed, portable, low ops)

- **Frontend / Edge:** **Cloudflare Workers (Static Assets)** for Vite/React SPAs (global edge, zero egress fees), or **Vercel** when running Next.js and wanting zero-friction SSR/ISR, Skew Protection, and PR preview deployments.
- **Backend API & Background Workers:** A standard **Dockerized service** (Node, Bun, Go, Python, or Rust) on **Railway**, **Fly.io**, or **Google Cloud Run**—avoiding serverless timeouts, supporting WebSockets and cron/workers natively, and keeping compute portable.
- **Database:** **PostgreSQL** on **Neon** (serverless database branching for per-PR preview environments) or **Supabase** (when bundling Postgres with Auth, Realtime, and Storage). Use **AWS RDS / Aurora** or **Google Cloud SQL** when already operating inside an existing AWS/GCP VPC.
- **DNS, WAF & Object Storage:** **Cloudflare DNS/WAF** + **Cloudflare R2** (S3-compatible object storage with zero egress fees).
- **Auth & Transactional Email:** **Better Auth** (self-hosted TypeScript with zero per-MAU tax) or **Clerk / WorkOS** (for B2B SSO/SCIM) + **Resend** or **Postmark**.
- **CI/CD & Secrets:** **GitHub Actions** using **OIDC keyless authentication** (no long-lived static cloud keys in CI secrets).
- **Observability & Release Safety:** **Sentry** (errors + release-tagged hidden source maps) + **OpenTelemetry** (shipped to **Better Stack** or **Grafana Cloud**) + **PostHog** (product analytics + feature flags for instant kill-switches).

### Cost-first escape hatch (zero PaaS markup)

When PaaS per-seat, compute, or bandwidth markups start hurting:

- **Cloudflare DNS/WAF + R2** in front of a **Hetzner** (or DigitalOcean) Linux VPS managed with **Kamal 2** (zero-downtime Docker deploys via Kamal Proxy) or **Coolify**, paired with managed Postgres (or self-hosted Postgres with automated R2/S3 backups via `pgBackRest` / WAL-G).

> **Why senior teams converge on these two setups:** Standard **Docker + PostgreSQL** prevents platform lock-in and keeps local, staging, and production identical; **Cloudflare DNS + R2** eliminates surprise bandwidth bills; and **OIDC + Sentry + feature flags** delivers safe rollouts and instant rollbacks from day one.

### Workload routing beyond standard web apps

- **High-scale / compliance microservices:** Start on **Google Cloud Run**, **AWS ECS Fargate**, or **Azure Container Apps** for managed scale-to-zero containers. Adopt **Managed Kubernetes** (**GKE Autopilot**, **EKS Auto Mode**, or **AKS**) only when multi-team scale, strict network/tenant isolation, or regulatory requirements justify Kubernetes operational overhead.
- **Mobile apps (iOS & Android):**
  - *React Native / Expo:* Use **Expo Application Services (EAS Build, EAS Submit, EAS Update)** for managed native builds, store submission, and policy-compliant OTA JS patches.
  - *Flutter / Native (Swift/Kotlin):* Use **GitHub Actions** or **Codemagic** with **Fastlane** for automated signing, TestFlight, and Google Play release tracks.
  - Configure universal/app links (`/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`), store privacy disclosures, and crash-free session gates before 100% rollout.
- **Desktop apps (macOS, Windows, Linux):**
  - Default to **Tauri v2** (lightweight Rust + system webview) or **Electron** (when bundled Chromium/Node APIs are required).
  - **OS code signing & notarization are mandatory in 2026:** Apple Developer ID + `notarytool` notarization on macOS; Azure Trusted Signing or an EV certificate on Windows to avoid SmartScreen blocks; AppImage/Flatpak/deb/rpm on Linux.
  - Host cryptographically signed auto-update manifests and installers on **GitHub Releases + Cloudflare R2** (or **CrabNebula Cloud** for Tauri) with separate `beta` and `stable` update channels.

---

## 3. Environments, configuration, and OIDC secrets

Run a strict three-tier environment model:

1. **Local:** Reproducible dev environment (`compose.yaml` for local Postgres/Redis/queues) with committed `.env.example` and untracked `.env.local`.
2. **Preview / Staging:** Ephemeral per-PR preview URLs paired with isolated preview data (e.g., Neon DB branches or seeded staging databases) so reviewers and E2E suites test real deployments before merge.
3. **Production:** Isolated accounts/projects, least-privilege IAM, and zero shared credentials with staging.

Secrets and config rules:

- **Eliminate static cloud keys in CI:** Use **OIDC federated identity** (GitHub Actions -> AWS/GCP/Azure/Cloudflare/Vercel) so short-lived tokens are minted per workflow run.
- **Centralize runtime secrets:** Store server/runtime secrets in your cloud Secret Manager, **Doppler**, or **Infisical** with audit logs and rotation schedules—never commit `.env` files or paste production secrets into chat/issues.
- **Separate public build vars from runtime secrets:** Validate public build-time inputs once at startup and keep private credentials strictly server-side per [Release & Deployment](../guardrails/frontend/engineering/release-and-deployment.md#guardrails) and [Security](../guardrails/frontend/engineering/security.md#guardrails).

---

## 4. CI/CD, feature flags, and safe database migrations

Use trunk-based development with short-lived branches and automated pipelines (pair with [Git Commit, Push, and Pull Request](../../.agents/skills/git-commit-push/SKILL.md) when preparing PRs).

### Recommended pipeline split

- **Pull Request pipeline (fast feedback):**
  1. Static gates: typecheck, lint, cycle check, secret scan, dependency audit.
  2. Test gates: unit + component/integration tests.
  3. Build & preview: build production artifact, deploy ephemeral preview, and run critical-journey Playwright E2E + accessibility smoke checks against the live preview URL.
- **Main / Release pipeline (build once, promote immutable artifact):**
  1. Build and sign the immutable artifact once (container image pinned by `@sha256` digest, static bundle, or signed mobile/desktop binary).
  2. Upload hidden source maps / dSYMs / ProGuard mappings to error tracking keyed by the exact release SHA.
  3. Run backward-compatible database migrations before shifting traffic.
  4. Roll out progressively and execute post-deploy smoke checks.

### Decouple deploy from release

- Put risky or user-facing features behind **feature flags** (**PostHog**, **OpenFeature**, **GrowthBook**, or **LaunchDarkly**). Deploying dormant code to production lets you enable it for internal testers first and disable it in seconds without a full redeploy.

### Expand-and-contract database migrations

Never ship destructive schema changes (`DROP COLUMN`, `RENAME TABLE`, type narrowing) in the same release as application code that depends on them:

1. **Expand:** Add new nullable columns/tables and dual-write if needed. Deploy old + new app versions safely.
2. **Migrate:** Backfill existing data in bounded batches and switch reads to the new schema.
3. **Contract:** In a subsequent release—after the previous app version is fully retired—drop the legacy columns/tables.

---

## 5. Domains, DNS, TLS, and edge security

- **DNS & Edge:** Manage DNS at **Cloudflare** (or your cloud DNS) with **TLS 1.3**, **HTTPS-only redirects**, **HSTS** (enable `preload` only after verifying every subdomain supports HTTPS), and basic **WAF / rate-limiting** rules on auth, checkout, and write endpoints.
- **Canonical hostname:** Pick either the apex domain (`example.com`) or `www.example.com` and `301`-redirect the other consistently.
- **Certificate & email records:** Add `CAA` records restricting which CAs may issue certificates for your domain, and configure `SPF`, `DKIM`, and `DMARC` (`p=quarantine` or `p=reject` once verified) for any domain sending transactional email.
- **Caching, rewrites & headers:** Configure `Cache-Control` separation (`no-cache` on entry HTML/`sw.js`, `immutable` on hashed assets), strict SPA/SSR rewrite boundaries (real `404` on missing `/assets/*` and `/api/*`), and security headers per [Release & Deployment](../guardrails/frontend/engineering/release-and-deployment.md#guardrails) and [Security](../guardrails/frontend/engineering/security.md#guardrails).

---

## 6. Observability, telemetry, and SLO alerting

Instrument with **OpenTelemetry (OTel)** from the start so logs, traces, and metrics stay vendor-portable:

- **Structured logs:** Emit JSON logs containing `timestamp`, `level`, `service`, `release`, `request_id`/`trace_id`, and sanitized domain context—never log tokens, passwords, or raw PII.
- **Error & crash tracking:** Capture unhandled exceptions and promise rejections in **Sentry** (or self-hosted **GlitchTip** / **Bugsink**) across frontend, backend, mobile, and desktop, linked to release SHAs and private source maps / debug symbols.
- **Synthetic & uptime monitoring:** Run scheduled multi-region synthetic checks (**Checkly** with Playwright or **Better Stack**) hitting `/healthz`, `/readyz`, and one end-to-end critical user path.
- **Product analytics & RUM:** Track Core Web Vitals and product funnels via **PostHog** or privacy-first **Plausible / Umami**, honoring consent and ad-blocker resilience per [SEO & Analytics](../guardrails/product/seo-and-analytics.md#guardrails).
- **SLO-based alerting:** Page on user-facing **symptom burn rates** (5xx error rate, p95/p99 latency, failed auth/checkouts, mobile crash-free session drop) rather than noisy single-host CPU spikes.

---

## 7. Progressive rollout, post-deploy smoke, and rollback

### Rollout strategy by workload

- **Static / Edge SPAs:** Atomic immutable deploy with prior-release hashed chunk retention and graceful service worker updates per [Release & Deployment](../guardrails/frontend/engineering/release-and-deployment.md#guardrails) and [Error Handling](../guardrails/frontend/engineering/error-handling.md#guardrails).
- **Containerized APIs / SSR:** **Blue/Green** or **Canary** traffic shift (`5% -> 25% -> 100%`) gated on `/readyz` health checks and error-rate thresholds.
- **Mobile apps:** Internal track -> TestFlight / Closed Beta -> Staged production rollout (`1% -> 5% -> 20% -> 100%`), pausing automatically if crash-free sessions dip below your floor (e.g., `< 99.5%`).
- **Desktop apps:** Publish to `beta` channel first, verify signed auto-update upgrade path on macOS/Windows/Linux, then promote to `stable`.

### Post-deploy smoke checklist

Immediately after production cutover (and during a 15–30 minute watch window):

1. Verify the live release identifier matches the deployed commit SHA and confirm HTTP cache/rewrite/404 headers per [Release & Deployment verification](../guardrails/frontend/engineering/release-and-deployment.md#verification-and-references).
2. Exercise the primary critical path (auth, core read/write, and checkout/webhook flow if applicable) in a clean browser session.
3. Watch error tracking, p95 latency, and server logs for regressions or unhandled rejections.

### Rollback readiness

- **Stateless web/API:** Revert to the previous immutable revision/image digest (should take `< 2 minutes`).
- **Feature-flagged changes:** Flip the kill-switch flag off immediately.
- **Database:** Rely on expand-and-contract forward compatibility rather than risky production down-migrations; maintain automated point-in-time recovery (PITR) backups and define explicit **RPO/RTO** targets.

---

## 8. Day-2 operations, launch hygiene, and cost control

Shipping is day one; staying healthy and affordable is day two:

- **Hard budget & quota guardrails:** Configure cloud billing alerts and hard caps on egress, serverless invocations, database autoscaling, and external/LLM API usage before launch day.
- **Automated maintenance:** Enable **Renovate** or **Dependabot** with grouped minor/patch PRs and CI auto-merge for low-risk updates; monitor domain and certificate renewals.
- **Rehearsed recovery:** Schedule a periodic **backup restore drill** into an isolated environment (untested backups are not backups) and keep short, runnable incident runbooks plus blameless postmortems for severity-1/2 incidents.
- **Public launch checks:**
  - Verify `robots.txt`, `sitemap.xml`, canonical URLs, and Open Graph previews per [SEO & Analytics](../guardrails/product/seo-and-analytics.md#guardrails).
  - Verify live-mode billing keys, idempotent checkout, and webhook signature verification per [Payments & Billing](../guardrails/product/payments-and-billing.md#guardrails).
  - Publish baseline legal/privacy pages (Privacy Policy, Terms of Service, support contact, and consent banner where required).
