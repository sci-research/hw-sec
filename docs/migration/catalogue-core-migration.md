# LTM-R3.2 — Catalogue Core Migration & Unit Tests

Date: 2026-12-01. Source pinned e764dfd51c0f79a0eac2edf5e70caef7e0a9189c. Target sci-research/hw-sec. [Manifest](source-to-target-manifest.md), [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md).

## Scope and provenance

User requested continuation of R3.2 after public-target scope review; interpreted as instruction to transfer the identified application code/test oracle only, not to publish research data or assign an open-source license. Source repository remains read-only. Redistribution rights/license scope and deployment approval remain separate gates; no license invented. Candidate texts screened for recognizable credential patterns (no matches); actual cited-paper test literals replaced with generic synthetic literals. No comprehensive secret scan or third-party rights clearance claimed.

| Target | Source blob | Change |
|---|---|---|
| src/core/catalogue-core.js | 486f403c09369e801c9133941d8ea2a061f1c014 | Exact copy; verified identical target Git blob |
| tests/unit/catalogue-core.test.cjs | 53806503dccbcb8547df65a3af9b4264b547fd09 | 21 source tests; paths/oracle location, generic Scopus sample and fulltext URL |
| tests/unit/csv-import.test.cjs | 9d2a7cbc7e4286b9350485b887df99d0fbd8f4cc | 4 source tests; path only |
| tests/oracle/catalogue.py | e9c746d389e698479f7566d57c0f24f9bd8d148f | Remove implicit source CSV/BibTeX paths; validate requires explicit input; no validator changes |
| tests/oracle/test_catalogue.py | c50413579df99c0677dab9fbeebbd4c710e47d0f | 14 source tests; synthetic schema fixture and generic fulltext URLs |
| tests/oracle/requirements.txt | 1d48032223887387698df7ad89aca8f0621154c9 | Original bibtexparser==1.4.3 |
| tests/unit/catalogue-roundtrip.test.mjs | new | 2 tests: actual synthetic canonical CSV validate/roundtrip; empty schema |

The core preserves 37-field schema, CSV/BibTeX, matching and non-destructive merge, validation, K/C/P classification, structured notes, DOI/abstract lookup logic and import preview/apply. No API calls in tests except mocked fetchers. Core is not yet connected to HTML or static deployment allowlist; application integration R3.5/R3.6. Python oracle runs in development only, not browser/build runtime.

## Test contract
- npm run test:unit includes .mjs/.cjs (6 existing infrastructure + 21 source catalogue + 4 source import + 2 new = 33 planned Node tests).
- npm run test:oracle runs 14 source Python tests (including actual CLI roundtrip). Python 3.12.12 CI, bibtexparser exact direct pin; transitive Python dependency resolution is not yet locked.
- npm test runs build, verify, Node tests, Python tests and 2 Chromium scaffold E2E tests.
- CI setup-python v6 pinned ece7cb06caefa5fff74198d8649806c4678c61a1 and installs oracle requirements. No deployment.
- Run locally: npm ci --ignore-scripts; python3 -m pip install -r tests/oracle/requirements.txt (prefer virtual environment); npm run build; npm run test:unit; npm run test:oracle.

## Runner evidence
Initial run 46685787050 was superseded by test README update (concurrency cancellation). [Framework CI run 46685923589](https://github.com/sci-research/hw-sec/actions/runs/46685923589), head ac6b72283c3a20ed9f420f44bf6c0ab0b084ad93, pending at latest check. Do not mark R3.2 accepted until required tests have passed. Audit findings from R2 remain release blockers. No application deployment, no real research catalogue, no new static assets.

## Subsequent runner evidence
Combined R3.2–R3.4 [run 46687640538](https://github.com/sci-research/hw-sec/actions/runs/46687640538), job 142785989080: Python 3.12.16 setup and oracle installation succeeded, 73 Node tests passed (0 failed), including all Catalogue, Analytics source/golden, structured notes, tag and workspace unit tests; 14 Python oracle tests passed (0.438s). Actual unit/algorithm and independent validator gates for R3.2/R3.3 accepted. Browser harness job still in progress at this check; full UI/functional parity not claimed.
