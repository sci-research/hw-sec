# LTM-R3.1 — Source-to-target Migration Manifest & Scope Review

Date: 2026-12-01. Source commit e764dfd51c0f79a0eac2edf5e70caef7e0a9189c, tree 4e0ad7618bd895a3afcfa97f371fd126c3a77b13, read-only. Target main before review: 02e702d493ed19e354f97332216c82361134eca6. [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md), [bootstrap acceptance](bootstrap-acceptance.md) normative.

Decision: manifest and initial publication-scope screening ACCEPTED; no source code or data transferred. Public-source transfer gate remains pending explicit confirmation of code redistribution rights and license scope. User requested framework migration; do not infer a particular open-source license or third-party redistribution clearance.

## Manifest (39/39 scoped tracked files)

All paths verified against immutable Git tree (not truncated). PRESERVE = copy approved original logic/content, ideally identical blob; ADAPT = limited documented changes; REPLACE = new generic file, never copy private config; TEST/DEV-ADAPT = development only, outside dist; EXCLUDE = no target copy. Target paths are planned. Source blob identities are already recorded in R1.1; do not replicate private corpus.

| Source path | Target path | Disposition | Phase | Constraint |
|---|---|---|---|---|
| research/literature/catalogue-core.js | src/core/catalogue-core.js | PRESERVE | R3.2 | Exact scientific/data logic; supply URL in VM tests. |
| research/literature/analytics/analytics-core.js | src/analytics/analytics-core.js | PRESERVE | R3.3 | All 13 methods and golden semantics. |
| research/literature/analytics/analytics.js | src/analytics/analytics.js | ADAPT | R3.5 | Path and integration only; preserve six views, chart options, drill-down and exports. |
| research/literature/analytics/chart-theme.js | src/analytics/chart-theme.js | PRESERVE | R3.5 | Theme baseline; redesign R5/R8. |
| research/literature/paper-workspace.js | src/workspace/paper-workspace.js | ADAPT | R3.4 | Session-only wording/callbacks; preserve fields/section behavior. |
| research/literature/notes-renderer.js | src/workspace/notes-renderer.js | PRESERVE | R3.4 | Preserve safe rendering options; dependency security gate remains. |
| research/literature/publication-tags.js | src/core/publication-tags.js | ADAPT | R3.4 | Change YAML fetch to config/publication-tags.yaml, preserve unknown IDs; generic examples. |
| research/literature/manager.js | src/publications/manager.js | ADAPT | R3.5 | Keep monolithic UI controller initially; strip default HTTP storage; no server persistence. |
| research/literature/index.html | src/index.html | ADAPT | R3.5 | Preserve DOM contract/script order; replace scaffold; remove default load/save controls. |
| research/literature/manager.css | src/styles/manager.css | PRESERVE | R3.5 | Check relative resources; retain baseline layout. |
| research/literature/paper-workspace.css | src/styles/paper-workspace.css | PRESERVE | R3.5 | Baseline presentation. |
| research/literature/analytics/analytics.css | src/styles/analytics.css | PRESERVE | R3.5 | Baseline presentation; inspect relative assets. |
| research/literature/publication-tags.yaml | src/config/publication-tags.yaml | REPLACE | R3.4 | Do not copy source definitions. Generate generic empty valid config after parser check; manual/unknown IDs preserved. |
| research/literature/research-notes-template.md | src/templates/research-notes-template.md | PRESERVE | R3.4 | Generic eight-section template, no filled research content. |
| research/literature/README.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/classification-framework.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/landscape-framework.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/landscape.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/literature-catalogue.csv | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/literature-catalogue.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/literature-selection.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/literature.md | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| research/literature/vendor/.gitignore | — | EXCLUDE | — | Source data/docs or generated vendor management; use target docs/build. |
| scripts/literature/README.md | — | EXCLUDE | — | Use target documentation. |
| scripts/literature/catalogue.py | tests/oracle/catalogue.py | DEV-ADAPT | R3.2 | Optional Python validator oracle; no implicit source data paths, no runtime backend; keep validate behavior. |
| scripts/literature/requirements.txt | tests/oracle/requirements.txt | DEV-ADAPT | R3.2 | Pinned bibtexparser dev only; verify installation/license. |
| scripts/literature/test_catalogue_core.js | tests/unit/catalogue-core.test.cjs | TEST-ADAPT | R3.2 | Paths, preserve cases incl JS/Python parity; separate explicit oracle test if necessary. |
| scripts/literature/test_csv_import.js | tests/unit/csv-import.test.cjs | TEST-ADAPT | R3.2 | Adapt file paths and VM URL. |
| scripts/literature/test_analytics.js | tests/unit/analytics-core.test.cjs | TEST-ADAPT | R3.3 | Preserve 14 cases; additional actual golden fixture comparison. |
| scripts/literature/test_paper_workspace.js | tests/unit/paper-workspace.test.cjs | TEST-ADAPT | R3.4 | Preserve cases, adapt path/session wording. |
| scripts/literature/test_publication_tags.js | tests/unit/publication-tags.test.cjs | TEST-ADAPT | R3.4 | Synthetic config, preserved parser/unknown tags. |
| scripts/literature/test_structured_notes.js | tests/unit/structured-notes.test.cjs | TEST-ADAPT | R3.4/R3.5 | Split core and UI checks; replace real batch1–4 and phase1-summary-update CSV reads with equivalent synthetic fixtures; record source case mapping. |
| scripts/literature/test_csv_import_ui.js | tests/unit/csv-import-ui.test.cjs | TEST-ADAPT | R3.5 | Static source contract checks adapted; not substitute for E2E. |
| scripts/literature/test_catalogue.py | tests/oracle/test_catalogue.py | TEST-ADAPT | R3.2 | Replace actual default catalogue header read with synthetic canonical fixture; CLI paths explicit. |
| scripts/literature/deps.sh | — | EXCLUDE | — | Superseded assets, outside framework, or server-only. Session guards covered by target R4 tests. |
| scripts/literature/install_ui.py | — | EXCLUDE | — | Superseded assets, outside framework, or server-only. Session guards covered by target R4 tests. |
| scripts/literature/merge_batches.py | — | EXCLUDE | — | Superseded assets, outside framework, or server-only. Session guards covered by target R4 tests. |
| scripts/literature/serve.py | — | EXCLUDE | — | Superseded assets, outside framework, or server-only. Session guards covered by target R4 tests. |
| scripts/literature/test_serve.py | — | EXCLUDE | — | Superseded assets, outside framework, or server-only. Session guards covered by target R4 tests. |

Counts: PRESERVE=8; ADAPT=5; REPLACE=1; EXCLUDE=15; DEV-ADAPT=2; TEST-ADAPT=8. All 39 paths unique and present in pinned source. Outside this scope, source references/, default CSV, all batch/master files, PDF, BibTeX, research findings, source AGENTS and private configs excluded. Target already has its own docs, CI and .gitignore.

## Publication scope screening

Read 14 candidate runtime/config/template bodies at pinned ref and 10 candidate dev/test bodies (seven JS tests, one Python test, catalogue.py, requirements.txt). Checked Git blob identity against tree and pattern-scanned for recognizable hardcoded credentials, named project/internal path markers and default/reference corpus coupling. No credential-pattern matches in those 24 texts. This is a limited static heuristic, not a comprehensive secret scanner or authorization proof. No private values copied in this review. Need per-file content review and provenance before actual public commit.

Findings:
- manager.js lines 7–8, 69, 89–131, 173–178, 412 reference defaultURL/loadDefault/saveDefault/PATCH support; remove default GET/PUT/PATCH, If-Match, X-Catalogue-Write, server persistence wording in R3.5; preserve validation, working revisions, drafts and explicit export; R4 finalizes.
- publication-tags.js line 61 loads publication-tags.yaml relative to document; adapt path to config/. Source YAML has four project publication definitions: exclude contents, not only deployment. Generic no-group YAML must be accepted by parser; keep valid unconfigured tag IDs and manual entry. No default catalogue.
- catalogue-core.js uses URL constructor and four public DOI/abstract services; VM harness needs URL and mocked fetch when needed. No new secret or network calls on boot. No unapproved scientific changes.
- Structured notes test reads real references/batch1–4.csv and phase1-summary-update.csv. Replace with synthetic eight-section and partial-update fixtures covering equivalent behavior; document differences, do not copy those inputs. Python validator test references source default catalogue; substitute synthetic input. catalogue.py has hardcoded default paths to source CSV/BibTeX; isolate dev oracle and require explicit paths if CLI retained.
- Existing tests contain synthetic examples, domain IDs and URLs; inspect literal fixtures individually before public transfer; replace any non-generic research material without silently reducing coverage. Source test_serve.py is out of scope; map relevant behavioral protections to R4 session tests.
- Source repository private, license metadata null; no LICENSE/COPYING/NOTICE filename found by scoped recursive tree-name check across pinned tree. This does not prove ownership or absence of other license terms. Target public, existing Pages enabled and automatic root-source publication risk unverified. Before copying actual source, confirm owner/redistribution permission and intended license; review file headers, third-party code and license notices. Do not invent license or change repo visibility. Before integrating a runnable app, verify Pages settings and prevent premature deployment of vulnerable dependencies. Existing audit finding B01 remains; trusted synthetic inputs only.
- Prior static audits have public source references, but this does not authorize further publication of private content. No application copied here.

## Dependency and path contract

Keep classic deferred script execution (document-relative paths): core/catalogue-core.js -> vendor/echarts/echarts.min.js -> analytics/chart-theme.js -> analytics/analytics-core.js -> analytics/analytics.js -> core/publication-tags.js -> vendor/markdown-it/markdown-it.min.js -> vendor/katex/katex.min.js -> workspace/notes-renderer.js -> workspace/paper-workspace.js -> publications/manager.js. CSS: vendor/tabler/tabler.min.css, styles/manager.css, styles/paper-workspace.css, vendor/katex/katex.min.css, styles/analytics.css. Verified original link/script sequence; adapt relative paths only. Icon URLs remain vendor/icons/. Do not use root-relative paths. Build allowlist stays index.html until R3.6 adds reviewed assets; integrate incrementally only when HTML dependency closure is ready. Update npm unit glob to include .test.cjs when adding source tests (currently only .test.mjs). Python oracle install/execute explicitly in CI if retained; no Python runtime. No silent skip or weakening of source test cases.

## R3 execution gates

| Step | Acceptance |
|---|---|
| R3.1 | 39/39 manifest, privacy review and outstanding publication gate documented |
| R3.2 | Approved Catalogue core blob preserved; source JS/CSV tests and dev oracle evaluated; canonical fixture round-trip |
| R3.3 | Approved Analytics core preserved; 14 source cases plus actual golden fixture comparison |
| R3.4 | Approved workspace, notes and tags; generic config, synthetic replacement tests |
| R3.5 | Approved manager/UI/styles; preserve DOM/event contract, eliminate default writes/loads; no deployment |
| R3.6 | Explicit asset allowlist, actual browser integration smoke; scaffold-only E2E assertions replaced |
| R3.7 | CI logs, source-to-target hash/diff and feature coverage report, remaining R4–R12 gates explicit |

No source test execution or functional parity claim in R3.1. Next R3.2 after publication/rights gate. Preserve source unchanged.
