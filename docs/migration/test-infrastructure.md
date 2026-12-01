# LTM-R2.4 — Test Infrastructure

Date: 2026-12-01. Scope: infrastructure only, before R3 application migration. Governed by [ADR-001](adr-001-csv-only-framework.md) and [functional parity matrix](functional-parity-matrix.md). No private corpus or source modifications.

## Test layers
| Layer | Implementation | Scope |
|---|---|---|
| Unit | tests/unit/infrastructure.test.mjs (node:test) | six infrastructure tests: pins/lock, fixture schema and escaping, expected-value contract, classic VM loader, build verification, negative artifact checks |
| Golden | tests/fixtures/catalogue.synthetic.{csv,json} | three valid intended canonical records, manually derived expectations; actual Catalogue/Analytics evaluation deferred R3 |
| Harness | tests/helpers/classic-core.mjs | classic scripts in dependency order, isolated VM context, JSON normalization for cross-realm equality |
| E2E | playwright.config.mjs, tests/e2e/scaffold.spec.mjs | two Chromium scaffold tests; actual app workflows deferred R3/R4 |
| Execution | .github/workflows/verify-test-infrastructure.yml | locked npm ci, Chromium with system dependencies, static build/verify, unit and E2E tests; synthetic report artifact |

The three fixture records use example.invalid URLs and fictional authors/titles. The first record includes Unicode, quotes and multiline legacy/unstructured notes intentionally; canonical structured notes and legacy schema variants are separate application tests for R3/R9. Expected values: N=3, primary P1=1, complete/partial/unclassified=1 each, reviewed=2; years 2020–2022 including gap, annual [1,0,1], relative P1 [100,null,100]; concept MTD=3, ISR=2, intersection=2, Jaccard=2/3. Fixture integrity test checks generated CSV serialization, not production parser.

## Commands
Use exact .nvmrc and locked npm; install browser explicitly:
```sh
npm ci --ignore-scripts
npx playwright install --with-deps chromium
npm test
```
npm test builds/verifies dist then runs test:unit and test:e2e. Separate commands require existing dist. Playwright uses loopback preview under /hw-sec/, one worker, no retries, trace on failure. No provider calls or live user data. Firefox/WebKit planned R10.

## Acceptance scope
- R2.4 verifies infrastructure and scaffold only; not functional parity, not 14 source analytics cases or 60 planned scenarios.
- Infrastructure unit tests partially exercise X02/X05/D01 and VM fixture contracts; browser smoke partially exercises L01/L02/X05/D01 against scaffold. No full requirement marked PASS.
- R3 migrates source tests and runs golden fixture against actual Catalogue/Analytics; R4 replaces scaffold assertions with real open/export and session behavior.
- Security findings from R2.3 and full dependency license review remain release gates. Existing automatic Pages publishing source/access must be verified before actual deployment; this workflow does not deploy. Synthetic fixtures excluded from generated dist; root publishing is a separate existing settings risk.
- CI action v4 deprecation warnings are R2.5 follow-up.

## Runner evidence
[Run 46681559132](https://github.com/sci-research/hw-sec/actions/runs/46681559132), head 706bf53e5d459cb32ea3d47a567031f6f8b4fcc8. Completed SUCCESS. Locked installation, Chromium install, 79-asset build/verify, six Node unit tests (6 pass, 0 fail), two Chromium scaffold tests (2 pass, 3.3 seconds), and synthetic report upload verified from job logs. R2.4 accepted at infrastructure scope; no application parity claim.
