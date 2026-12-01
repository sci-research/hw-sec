# LTM-R2.5 — GitHub Actions CI Foundation

Date: 2026-12-01. Normative [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md). CI is verification only; no deployment or repository write permissions.

## R2.4 completion gate
Historical run [46681559132](https://github.com/sci-research/hw-sec/actions/runs/46681559132), success: 6/6 unit infrastructure tests, 2/2 Chromium scaffold tests (3.3 s), zero failures; verified from actual job logs. Application algorithm tests deferred R3 and full parity R10.

## CI contract
[ci.yml](../../.github/workflows/ci.yml) triggers on main pushes (documentation-only docs/** and README.md excluded), main pull requests, manual dispatch. Concurrency cancels outdated runs for the same ref. Contents read only, no persistent checkout credentials, no secrets, no deployment job. Cache npm download cache keyed by lockfile; do not cache node_modules. Exact Node/npm and npm ci --ignore-scripts.

| Job | Acceptance scope |
|---|---|
| build-unit | Lock consistency, two deterministic builds, explicit exclusion probe, artifact verification, node:test; upload manifest |
| browser | Locked install, build/verify, pinned Chromium with system dependencies, Playwright tests, upload synthetic report |
| security-report | npm audit against lockfile, require well-formed report, emit warning for known findings, upload report; not release approval |

All three jobs are independent. GitHub Actions v6 refs inspected at source, node24 runtime confirmed and pinned by immutable SHA: checkout d23441a48e516b6c34aea4fa41551a30e30af803, setup-node 249970729cb0ef3589644e2896645e5dc5ba9c38, upload-artifact b7c566a772e6b6bfb58ed0dc250532a479d7789f. Replaces deprecated Node 20 action runtime from bootstrap. Historical workflows bootstrap-lockfile, verify-static-build, verify-test-infrastructure removed from active workflow directory; original commits and run evidence remain. No CI job can automatically commit lockfiles.

## Verification
First consolidated run after bootstrap retirement: [46682648296](https://github.com/sci-research/hw-sec/actions/runs/46682648296), head bdd8a015d566621b1707b7531aa5b25ae83935af. Audit report produced successfully: 3 high, 1 moderate, 1 low, 0 critical, 5 total, npm audit exit code 1. Report job deliberately distinguishes valid audit reporting from vulnerability-free release. Known baseline findings remain release blockers; do not deploy compatibility pins. No auto-fix --force. Full license review and security remediation remain open. Final run conclusion: SUCCESS, 3/3 jobs. Actual build/unit logs: two identical verified builds (79 assets plus manifest), six tests passed, zero failures; browser logs: two tests passed (873 ms). Manifest, audit and browser report artifacts uploaded. No Node 20 action deprecation warning in inspected unit/browser logs. R2.5 accepted at scaffold CI scope.

## Boundaries and risks
- Synthetic fixtures only; artifacts excluded from dist. Allowlist and hash verification do not prove absence of sensitive content in allowed files; review content.
- Repository metadata now reports public and has_pages=true. Existing automatic Pages runs observed; CI does not change publishing settings or deploy. Existing Pages publishing source not verified; repository-root publication is not an approved release. Confirm Pages configuration and dist-only publishing before R11; do not commit sensitive material anywhere in this public repository.
- Branch protection/required status checks not configured or verified; CI foundation is automated verification, not enforced merge policy.
- R2.5 accepted only after actual CI run finishes successfully; R2.6 final bootstrap acceptance separately. No functional parity claim.
