# LTM-R3.5 — Publications Manager & HTML/CSS Integration

Date: 2026-12-01. Source pinned e764dfd51c0f79a0eac2edf5e70caef7e0a9189c, read-only. [ADR-001](adr-001-csv-only-framework.md), [source-to-target manifest](source-to-target-manifest.md) and [parity matrix](functional-parity-matrix.md).

## Source migration
| Target | Source Git blob | Disposition |
|---|---|---|
| src/publications/manager.js | e04e01bccf3d490834918d8a3a230ebe38114438 | Adapt storage/lifecycle only; target 33e2ed90e657b5daa99fc77a714954ba37c71057 |
| src/index.html | 52de3bacf498744e0b9ae515a9473544563e26f7 | Adapt relative assets, controls, generic subtitle and session wording; target 9fbbce0c3d0ac35696d5832fc732f47b5b21562c |
| src/analytics/analytics.js | d9409ac64838be14c05032fca5ed4b5aa336c56f | Copy original UI logic |
| src/analytics/chart-theme.js | aac21d47d97a658fc8a25b15bae01fe20a6cc824 | Copy original |
| src/styles/manager.css | b846ca189e5f18f785afbdd1d50876cae67a88a8 | Copy original |
| src/styles/paper-workspace.css | 9f61431dce0389db645caf162d7ec8e574ec0735 | Copy original |
| src/styles/analytics.css | 2d9534bd0b18438e62870d5e8a7100b889cfd58b | Copy original |

No redesign or scientific algorithm changes. Original classic defer script sequence, DOM IDs except retired default controls, six analytics views, 50% Publication column, summary display, import dialogs, lookup, filtered exports and chart UI retained. Actual runtime behavior requires test evidence.

## Session adaptation
- Cold boot has zero rows; no default catalogue request. Open CSV replaces working state after parse and discard confirmations; async read checks token and revision. New catalogue is an explicit user action (empty in-memory target), not seeded data.
- Remove default load/save controls, defaultURL, server PUT/PATCH, ETags, patch support and diskRows. Static scan confirms none of these identifiers, localStorage/sessionStorage/IndexedDB references remain in manager. Its single fetch site is explicit DOI/abstract lookup; tag config loads separately.
- Accepted fields/sections use same expected-value and row identity checks, validation and revision increment; successful apply updates memory and tells user to export. Unapplied other drafts remain separate. Full editor and CSV import wording updated. Filtered exports do not clear dirty state. Export all validates, confirms draft exclusion and header-only output; requests download and marks no changes since last export request, not proof of disk write. Reload clears session; beforeunload guard best effort. R4 must verify all lifecycle guards, async races, revisions, export semantics and empty/invalid cases.
- Generic subtitle removes research-specific branding; no private tags/data.

## Build integration
Advance explicit application allowlist in this step because replacing the entry point requires its dependency closure for CI to run. Fourteen app assets allowed (index, eight JS modules, three CSS, generic YAML and template). Verified all direct HTML non-vendor refs are allowlisted. R3.6 verifies full deployed-path closure, artifact integrity and integration across browser, not production deployment. Existing automatic Pages workflow remains independent and source settings unverified; do not regard it as approved dist publishing. Vulnerable baseline remains for synthetic compatibility tests only; no untrusted input use or release approved.

## Tests
- Restore 3 original CSV import UI static-contract tests and deferred structured-notes list summary/50% column test; expected Node total 77. Existing R3.4 73 Node, 14 Python and 5 Chromium passed in run 46687640538 (browser log 5 passed, 2.3s). R3.4 isolated module gates accepted.
- Update two scaffold E2E tests for integrated cold start/static preview, keep three isolated workspace harness tests on about:blank to avoid duplicate globals.
- Add three actual integrated E2E cases (synthetic CSV open/list/filter/export roundtrip; category apply/export/list; six analytics tabs/shared filters/JSON report). Expected Chromium total 8; Python total 14; expected all suites 99. Scope representative, not full 60-scenario functional parity.
- CI [run 46690336684](https://github.com/sci-research/hw-sec/actions/runs/46690336684), head 13548384f1337ec96db6575e43d2b171fb2b3d90. Pending at initial observation. Record actual logs before claiming runtime success. No app deployment authorized, source unchanged.

Next R3.6 static asset integration/closure and E2E smoke after runner verification.

## R3.5 final runner acceptance
Run 46690336684 completed SUCCESS, 3/3 jobs. Job 142797848033 logs: 92 allowlisted assets verified twice, 77 Node tests passed (0 failed), 14 Python oracle tests OK. Job 142797847665 logs: 8 Chromium tests passed (6.1s). All 99 defined tests passed. R3.5 baseline UI integration accepted, not full application parity or release approval. Existing automatic Pages run 46690540439 succeeded separately; publishing source/configuration remains unverified and was not changed by this task.
