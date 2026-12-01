# LTM-R4.1 — Catalogue State Model

Date: 2026-12-01. Governing [ADR-001](adr-001-csv-only-framework.md), [functional parity matrix](functional-parity-matrix.md), [R3 regression](baseline-regression-acceptance.md). Development preview remains at R3.8; R4.1 is an isolated module and is not yet linked or deployed.

## Audit of current baseline

Manager currently owns mutable rows, loaded, sourceName, dirty, revision, open/CSV/lookup tokens, operationBusy, editor and workspace drafts. Full open replaces rows after parse/discard checks; partial apply mutates a field; full edit/add/remove/import mutate or replace rows; full export clears dirty when download requested. Current guards use reference identity and revision. These are integration points, not new defects proven by this audit.

## Model

src/core/catalogue-state.js: classic script CatalogueState.create(Catalogue), private per-instance accepted state. No I/O, DOM, network or persistent browser storage.

| State | Meaning |
|---|---|
| rows | Frozen array of frozen canonical 37-string records in original order |
| revision | Monotonic accepted-state version; starts 0; advances on replacement and changed commit |
| session | Generation of full catalogue replacement; starts 0, advances on Open/New |
| source | none / csv / new, display name only |
| checkpoint | null at cold boot; opened/new at replacement; export-request after full CSV request |
| lastExportRequestedRevision | null until full export request in this session |
| dirty | checkpoint exists and checkpoint.revision differs from current revision |
| loaded / count | Derived from source and rows |

Public API: snapshot(), replace(rows,{kind,name},expectedRevision), commit(rows,expectedRevision), markExportRequested(expectedRevision), requireRevision(expectedRevision). Exact revision required for every mutation/checkpoint. Structural shape check is atomic (37 own string fields); copy external records and preserve unchanged owned record references; no-op commit does not advance revision. Full replacement always advances generation/revision even if same content; old operations stale. New is explicitly empty. Initial blank state differs from a loaded header-only catalogue. Snapshot is read-only; draft values are not accepted records.

Semantic validation stays with Catalogue.check and import preview/apply. Open may retain semantically invalid records for correction; controller must block invalid export and validate each accepted edit. Model is not a semantic validator. Manager must confirm discard before invoking replace, guard stale async tokens, map queue/record references after immutable replacements, and handle first manual add via explicit new+commit; no implicit background seed. Current mutable controller cannot simply replace rows with frozen values: staged integration R4.2–R4.4. Workspace owns independent field/section drafts; full form draft and import preview remain controller-owned. Filters/analytics are derived views, never owners of accepted state.

Dirty means accepted changes since the open/new baseline or last full export request, not proven disk persistence. Filtered reports and draft-only edits do not move checkpoint; no claim of OS write success. R4.5 will bind full-export guard and explicit wording; R4.6 handles navigation, async race and conflict guards. No cross-tab sync; each instance starts empty.

## Test contract
13 new tests in tests/unit/catalogue-state.test.mjs: cold start; CSV open; explicit empty; immutable snapshots/caller alias isolation; atomic mutation and unchanged identity; no-op; stale operations; shape/descriptor rejection; semantic invalid retention; export checkpoint; stale export; replacement invalidation; separate instances/reload. Actual canonical synthetic fixture used. Expected total 93 Node + 14 Python + 12 Chromium = 119. Existing live 106-test baseline unchanged. Model not added to HTML or build allowlist until integration; no Pages trigger. R4.1 acceptance requires actual model tests pass; complete lifecycle acceptance deferred to R4.8.

## R4 sequence
R4.1 model; R4.2 full Open/New and async read; R4.3 accepted edits/removal/import and revision integration; R4.4 partial apply and independent drafts; R4.5 export/checkpoint; R4.6 navigation/conflict; R4.7 lifecycle E2E and regression; R4.8 acceptance. No redesign or changes to scientific algorithms.

## Initial runner result
Run 46695937469, job 142815961657: 92/93 Node tests passed. One immutable array test assertion failed because TypeError originated in the separate VM realm (same error name, different prototype); actual mutation was rejected. Fixed test assertion to check error name and unchanged records in commit 460a4a47cd51c2f8bfbc7ef74873b33caa3d573e. Model unchanged. Full CI rerun required; no acceptance until actual evidence.

## Final R4.1 acceptance
[Run 46696264101](https://github.com/sci-research/hw-sec/actions/runs/46696264101) SUCCESS. Unit job 142817000408: 93/93 Node, 14/14 Python oracle (0.542s). Browser job 142817001224: 12/12 Chromium (10.0s). All 119 tests passed, R4.1 accepted. R4.2 links model into manager and adapts all accepted-state mutation entry points to avoid dual ownership; detailed edit/draft/export acceptance remains in R4.3–R4.5.
