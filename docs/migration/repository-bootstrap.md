# LTM-R2 — Repository Bootstrap

## R2.1 — Project Directory Structure

Date: 2026-12-01. Source remains read-only at e764dfd51c0f79a0eac2edf5e70caef7e0a9189c. [ADR-001](adr-001-csv-only-framework.md) and [master plan](master-plan.md) govern this scaffold.

| Path | Responsibility |
|---|---|
| src/core/ | Catalogue core and session state |
| src/publications/ | Publications and import UI |
| src/workspace/ | Paper and notes workspace |
| src/analytics/ | Scientific algorithms, views and export |
| src/styles/ | Presentation, tokens and layout |
| src/config/ | Generic config only |
| src/templates/ | Generic research notes template |
| scripts/ | Build, preview, optional CLI |
| tests/fixtures/ | Synthetic test inputs only |
| .github/workflows/ | Future CI and Pages workflows |

Directories are tracked via .gitkeep or README. Git does not track empty directories. index.html and functional code deferred to R3; package.json/lockfile to R2.2; generated dist/ and vendor assets to R2.3; test harness to R2.4; workflows to R2.5; DESIGN.md to R5. No data/ or persistent storage adapter. No Pages deployment or visibility changes.

Root .gitignore excludes generated artifacts, environment files and research data formats, with synthetic fixture exceptions. Ignore rules are a convenience, not a security boundary; later build/CI allowlist and privacy checks are required. No app tests/build executed in this scaffold step.

## R2 roadmap

| Task | Status |
|---|---|
| R2.1 Project Directory Structure | Complete scaffold |
| R2.2 Package & Dependency Configuration | Complete — genuine lockfile and npm ci verified; [security/license gates remain](dependency-configuration.md) |
| R2.3 Reproducible Static Build System | Complete scaffold — [runner evidence](static-build.md) |
| R2.4 Test Infrastructure | Complete — [6 unit + 2 E2E passed](test-infrastructure.md) |
| R2.5 GitHub Actions CI Foundation | Complete — [3/3 CI jobs successful](ci-foundation.md) |
| R2.6 Repository Bootstrap Acceptance | Complete — [scaffold acceptance and remaining release gates](bootstrap-acceptance.md) |
