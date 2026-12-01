# LTM-R3.6 — Static Asset Integration & E2E Smoke Tests

Date: 2026-12-01. [R3.5 integration](ui-integration.md), [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md). No scientific algorithm or UI changes. No private catalogue, no new deployment authorization.

## Previous gate
R3.5 run [46690336684](https://github.com/sci-research/hw-sec/actions/runs/46690336684) SUCCESS; 77 Node, 14 Python and 8 Chromium tests all passed (99/99). 92 allowlisted assets plus build-manifest.json verified. R3.5 accepted at baseline integration scope.

## Asset closure
Add tests/unit/static-asset-closure.test.mjs (3 tests), executed by existing unit CI.
- Compare generated manifest non-vendor files to explicit 14-app-asset allowlist; deny research data formats and private/test directories.
- Resolve 16 static HTML script/link references under synthetic /hw-sec/ origin; enforce original 11-script order. Inspect CSS url() and quoted @import references, including KaTeX fonts; ignore embedded data URLs and local fragments, not source maps. Confirm six dynamic analytics icon paths and generic YAML fetch path. Require all referenced local assets to exist in manifest.
- Negative tests reject missing, external, root-relative and prefix-escaping references. This checker targets known application markup/CSS conventions and runtime references; not an exhaustive parser or scanner for arbitrary dynamically constructed URLs. Existing SHA256 and reproducible-build checks remain.
- No change to allowlist; no new runtime dependencies. Build content is unchanged from R3.5.

## Browser smoke tests
Add tests/e2e/static-smoke.spec.mjs (4 tests):
1. Pasted partial CSV: preview initially skips; explicit selection updates concepts only; export verifies accepted state and unrelated category.
2. BibTeX paste/review/add to explicit new empty catalogue; export verifies key/title.
3. Actual SVG and PNG figure download; inspect SVG title and PNG signature/dimensions.
4. Actual notes math and six analytics views; check generic config/font requests, no external requests, HTTP errors or page exceptions in exercised flows.

All inputs synthetic; no live DOI lookups or private data. Prior 8 browser tests retained. Expected combined suite 80 Node + 14 Python + 12 Chromium = 106. New tests do not replace full functional parity, lifecycle race/conflict, performance, cross-browser or live provider checks.

## Runner and release gates
Combined [run 46691545859](https://github.com/sci-research/hw-sec/actions/runs/46691545859), head bb08e1378c6259e85e73e352038a3015c4e5a51a; initial observation pending. Record actual completed evidence before closing R3.6. Existing separate Pages build/deployment workflow succeeded at R3.5 commit 2dde52f (run 46690540439), and continues to trigger on pushes. This is a real hosting configuration risk, not approved release evidence. Publishing source unverified, no Pages settings changed. Confirm hosting configuration before approved deployment; security audit findings and full license/redistribution review remain open. Use trusted synthetic data only until dependency remediation. Next R3.7 baseline regression acceptance after verification.

## Final acceptance
Final evidence: run 46691545859 completed SUCCESS (3/3 jobs); browser job 142800229335 confirms 12/12 tests passed in 10.8s, including all four new smoke tests. Combined 80 Node + 14 Python + 12 Chromium = 106/106 PASS. R3.6 and R3.7 accepted at baseline scope. Not release approval.
