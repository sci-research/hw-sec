# LTM-R3.3 — Analytics Core Migration & Golden Tests

Date: 2026-12-01. Source pinned e764dfd51c0f79a0eac2edf5e70caef7e0a9189c. [R1.5 analytics audit](analytics-algorithm-audit.md), [R3.1 manifest](source-to-target-manifest.md), [ADR-001](adr-001-csv-only-framework.md) and [parity matrix](functional-parity-matrix.md) govern this step.

## Migration evidence
| Target | Source blob | Disposition |
|---|---|---|
| src/analytics/analytics-core.js | 9215bd0098476c16a96de8a9d8d9cb931a61f9b2 | Exact byte-preserving copy; target blob SHA verified identical |
| tests/unit/analytics-core.test.cjs | f9692401ac8f283f1218609ecda7cd90b84efdd0 | All 14 source cases preserved; only source path changes |
| tests/unit/analytics-golden.test.mjs | New | Eight additional executable golden tests using actual synthetic CSV loaded by Catalogue.parseCSV |

Preserve all 13 AnalyticsCore methods and all six report views. No changes to deduplication, primary P, missing-year, percentage, co-occurrence or Jaccard semantics. The core is not included in static allowlist or linked from scaffold HTML; analytics UI, ECharts interactions, SVG/PNG and browser integration are later R3.5/R3.6. No private corpus or new research metadata; only synthetic fixture. No source modifications or deployment approval.

## Golden test register
| Group | Verification |
|---|---|
| G01–G03 | Actual canonical CSV parse, N=3, primary/core=1, classification complete/partial/unclassified=1 each, abstract=1, reviewed=2, duplicate key invariance, years and annual gap |
| G04–G05 | All seven trend dimensions, P1 any/primary, relative null denominator, cumulative selected-range exact bib_keys |
| G06 | K/C/P classification, four P assignments, multi-label membership, exact primary/any keys |
| G07–G09 | Five matrix types, representative exact intersections/keys, corpus and row denominators, unknown axes, null vs zero, P primary toggle |
| G10 | Concept counts MTD=3, ISR=2, CFI=1; intersection=2, Jaccard=2/3, threshold changes edges not cells |
| G11 | Venue and evidence distributions, timelines, exact memberships |
| G12 | All six report views, report schema/settings, valid keys, row denominator/provenance, trend gap null, CSV formula guard |
| Cross-cutting | Empty corpus, filtered denominator, no input mutation |

Floating comparison absolute tolerance 1e-9, exact keys/counts, null distinct from zero. Tests are representative; not all possible matrix combinations/edge cases or full UI parity. Scientific changes require separate review.

## Acceptance status
Core target hash verified. 14 source tests and eight golden tests committed. Combined expected suites: 55 Node tests (33 prior + 22 analytics), 14 Python oracle, 2 Chromium scaffold E2E, 71 total. Existing R3.2 CI run 46685923589 was still pending when this step began, then cancelled by concurrency on new code pushes. No R3.2 acceptance claimed yet. Consolidated run [46686496960](https://github.com/sci-research/hw-sec/actions/runs/46686496960), head 5db9ba7a4477e719b862879846804d8ee0c34a78, pending at initial check. Require actual test evidence before acceptance of R3.2/R3.3. Known security, license and Pages publishing gates remain; no actual deployment. Next R3.4 after verification.

## Subsequent runner evidence
Combined R3.2–R3.4 [run 46687640538](https://github.com/sci-research/hw-sec/actions/runs/46687640538), job 142785989080: Python 3.12.16 setup and oracle installation succeeded, 73 Node tests passed (0 failed), including all Catalogue, Analytics source/golden, structured notes, tag and workspace unit tests; 14 Python oracle tests passed (0.438s). Actual unit/algorithm and independent validator gates for R3.2/R3.3 accepted. Browser harness job still in progress at this check; full UI/functional parity not claimed.
