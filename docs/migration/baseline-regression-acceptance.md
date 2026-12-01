# LTM-R3.7 — Baseline Regression Acceptance

Date: 2026-12-01. Reviewed main 34cead18b27851d9e1c7de5e343d17e97e44e639 (tree 1c36dcd76d3e7e0ede5aa8eae8f9e4a56ca51b69). Source e764dfd51c0f79a0eac2edf5e70caef7e0a9189c, read-only. Normative [ADR-001](adr-001-csv-only-framework.md), [manifest](source-to-target-manifest.md), [parity matrix](functional-parity-matrix.md).

## Integrity and scope
14/14 application paths present. Nine identical Git blobs verified by pinned source and target tree comparison: Catalogue Core (486f403c09369e801c9133941d8ea2a061f1c014), Analytics Core (9215bd0098476c16a96de8a9d8d9cb931a61f9b2), Analytics UI, Chart Theme, Notes Renderer, three CSS files, Notes Template. Four adapted files (manager, HTML, workspace, tag loader), one replaced (generic empty tag YAML). Workspace and tag loader exactly match documented source transformations; manager static check no default storage identifiers, ETag or browser persistence references; one fetch site for explicit metadata lookup. HTML has no default load/save controls. No changes to scientific algorithms. Six tracked CSV files are synthetic fixtures under tests; no actual corpus/BibTeX/PDF or default data. Both tree responses not truncated.
 
## Execution evidence
[Run 46691545859](https://github.com/sci-research/hw-sec/actions/runs/46691545859), head bb08e1378c6259e85e73e352038a3015c4e5a51a. Git compare to reviewed main shows three Markdown files only; executable tree unchanged. Unit job 142800229273 succeeded: 92 allowlisted assets plus manifest verified twice, deterministic manifests; 16 HTML references, 60 CSS font references, six runtime icons; all 3 closure tests pass; 80 Node tests pass, 0 fail; 14 Python oracle tests OK (0.375s). Audit job 142800228635 succeeded reporting 5 affected packages (3 high, 1 moderate, 1 low, 0 critical; exit 1). Browser job 142800229335 was still installing pinned Chromium at last observation. 94/94 executed tests passed; 12 browser tests not yet verified. Earlier R3.5 run 46690336684 passed 99/99 including 8 Chromium tests; cannot substitute for new smoke tests.
 
## Baseline gates
| Gate | Result |
|---|---|
| R3.1 manifest | PASS 39/39 scope; source rights/license gate remains |
| R3.2 Catalogue Core | PASS hash and unit/oracle |
| R3.3 Analytics Core | PASS hash, 14 original + 8 golden |
| R3.4 Workspace Notes Tags | PASS prior module/browser harness and current unit |
| R3.5 Publications UI | PASS prior integrated 99 tests |
| R3.6 static asset closure | PASS build, unit and browser smoke |
| R3.7 baseline regression | PASS baseline; release gates remain |

73 requirements (59 preserve, 12 adapt, 2 remove) and 60 acceptance scenarios remain normative. Baseline acceptance is not full scenario acceptance; no new test execution in R3.7. Review evidence per requirement and run remaining scenarios in R4–R10.

## Residual gates
- R4: L01–L07, W04–W05, I08, X05. Verify explicit open/new/export, dirty state vs last export request (not disk persistence), guard discard/drafts, revision and async races, independent tabs, reload, invalid/empty CSV, accepted-only exports. Current manager clears dirty when download requested, not when write verified; document and test that meaning.
- Security: five affected packages remain; only trusted synthetic input until remediation and regression. No production clearance. Full license and redistribution review pending; do not invent license. Existing automatic Pages workflows observed, publishing source remains unverified; no approved deployment or settings change. Resolve before public runtime release, not merely after UI redesign.
- R5–R10 design, complete application parity and cross-browser/performance, R11 hosting/provider verification, R12 release acceptance.
 
Next: finish R3.6 browser gate and record R3.7 final decision before R4. No changes to application or source repository in this review.

## Final acceptance and Pages diagnosis
Final evidence: run 46691545859 completed SUCCESS (3/3 jobs); browser job 142800229335 confirms 12/12 tests passed in 10.8s, including all four new smoke tests. Combined 80 Node + 14 Python + 12 Chromium = 106/106 PASS. R3.6 and R3.7 accepted at baseline scope. Not release approval.
Existing Pages run 46692275453 builds with Jekyll, serving repository README rather than npm dist. Connector cannot read/change Pages admin settings. Manual `.github/workflows/pages.yml` prepared at 76dbcb84f0c60e7e7e385c77d94c231944aed80b; requires explicit release approval, successful npm audit (low or higher blocks), full regression and verified dist. No actual application deployment performed. Owner must choose GitHub Actions as Pages source; current audit fails and publication remains blocked until remediation and license clearance. R4 next. Recommend moving dependency remediation and Pages preparation ahead of public preview.
