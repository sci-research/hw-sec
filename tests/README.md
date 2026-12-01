# Regression tests

R2.4 infrastructure; [parity matrix](../docs/migration/functional-parity-matrix.md) is the application acceptance contract.

- unit/: Node.js built-in runner, locked toolchain, fixture schema, VM harness and artifact verifier tests.
- helpers/: classic-script VM loader and cross-realm JSON normalization, reused for source oracle tests at R3.
- fixtures/: synthetic canonical CSV/JSON only; expected analytics values manually derived. They are not yet measured against application code.
- e2e/: Playwright Chromium scaffold checks; replace scaffold text assertions with actual application checks in R3/R4. Firefox/WebKit compatibility planned R10.

Run from root after selecting .nvmrc:
```sh
npm ci --ignore-scripts
npx playwright install --with-deps chromium
npm test
```
For a machine with browser system libraries installed, use npx playwright install chromium. npm test builds and verifies dist before running tests. To run unit or E2E separately, build first. Tests use a local preview server; no network provider calls, no real research corpus. Fixtures never included in dist. Known vulnerable baseline libraries must not be used to process untrusted data; remediation and full license review remain release gates. Do not publish test reports containing data.

## R3.2 migrated Catalogue Core tests

Select a Python development virtual environment and run `python3 -m pip install -r tests/oracle/requirements.txt` before `npm test` or `npm run test:unit` (JS/Python parity test invokes python3). `npm run test:oracle` runs the independent Python suite. Python is not required for static build/preview or browser runtime. Fixtures are synthetic; source core is preserved exactly.
