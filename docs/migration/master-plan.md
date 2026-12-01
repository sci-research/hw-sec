# Literature Tool Migration — Master Plan

Date: 2026-12-01. Source [HWArch4MTD/research@e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c), read-only. Target sci-research/hw-sec. R1 and R2 accepted at specification/bootstrap scope; R3 next. See [bootstrap tracker](repository-bootstrap.md).

[ADR-001](adr-001-csv-only-framework.md) and [parity matrix](functional-parity-matrix.md) govern all implementation. No default/demo CSV, no private corpus, no backend or catalogue browser persistence. User-managed CSV only. Preserve all non-storage features and scientific calculations; redesign presentation under DESIGN.md.

| Phase | Status | Deliverable / gate |
|---|---|---|
| R1 Audit & Baseline | Complete static | Seven audit steps and consistency checks |
| R2 Repository Bootstrap | Complete — [bootstrap acceptance](bootstrap-acceptance.md) | Layout, package/lockfile, CI skeleton, dependency install, licenses and security checks |
| R3 Baseline Migration | Complete — [106/106 baseline tests accepted](baseline-regression-acceptance.md); [R3.8a remediation and live preview accepted](security-remediation.md); final release gates remain | Pinned source core and UI contracts, synthetic fixtures outside dist, source unit tests; exclude default data/server writes |
| R4 In-memory Catalogue Lifecycle & CSV I/O | [R4.1 accepted (119/119)](catalogue-state-model.md); [R4.2 integrated Open/New](catalogue-open-new.md) — CI verification pending | Remove residual default controls/requests, session revision/drafts/dirty guards; L01–L07, W04–W05, I08, X05 |
| R5 DESIGN.md Foundation | Planned | Google DESIGN.md spec, tokens, components, accessibility, lint |
| R6 Publications UI | Planned | P01–P07 and import/export entry points |
| R7 Paper Workspace UI | Planned | W01–W06, N01–N06, C01–C05 |
| R8 Research Analytics UI | Planned | A01–A12, six views, preserve scientific results |
| R9 CSV Interoperability & Round-trip | Planned | Canonical 37, legacy 34–36, partial import, BibTeX, I04–I08, X01–X04; no corpus migration |
| R10 Functional Regression | Planned | Execute applicable 60 scenarios, source oracle, browser E2E, synthetic benchmark |
| R11 GitHub Pages Deployment | Planned | Verify hosting/access and approval; allowlisted dist, prefix smoke, D01–D03/X05 |
| R12 Release Acceptance | Planned | 71 retained/adapted requirements pass applicable checks, 2 removal checks pass; approved exceptions only |

Proposed layout: README.md, AGENTS.md, DESIGN.md, package.json/lockfile, src/{core,publications,workspace,analytics,styles,config,templates}, scripts/, tests/fixtures/ (synthetic only), docs/migration/, .github/workflows/, generated dist/. Preserve classic script order and DOM IDs initially; exact layout verified in R2/R3. No data/ default catalogue or persistent storage adapter.

Node/npm and optional Python CLI/test oracle development-only. Pin existing library versions initially, review security advisories and licenses. Each phase records changed paths, commit, actual test evidence and residual risks. Never mark deferred checks PASS. R1 acceptance is not application readiness.
