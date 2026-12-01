# LTM-R2.2 — Package & Dependency Configuration

Date: 2026-12-01. Status: COMPLETE for dependency configuration and locked installation — original local DNS blocker resolved on GitHub runner. See [R2.3 build evidence](static-build.md). Security remediation and full license review remain release gates.

## Toolchain
- Node.js 24.22.2 LTS, npm 11.19.1 (official archive: https://nodejs.org/en/download/archive/v24.22.2).
- .nvmrc and package.json engines pin the exact versions; packageManager records npm version, .npmrc enables engine-strict, save-exact, package-lock.
- Actual execution environment reports Node 22.16.0 and npm 10.9.2. It is not the target toolchain. No target-version installation or CI verification claimed.
- Browser library source pins: @tabler/core 1.7.5, @tabler/icons 3.34.1, echarts 5.6.0, katex 0.16.22, markdown-it 14.1.0. Retained as compatibility baseline only, not release-approved.
- Development-only: @google/design.md 0.4.0 (https://www.npmjs.com/package/@google/design.md), @playwright/test 1.65.1 (https://www.npmjs.com/package/@playwright/test); verified published versions, not installed/tested. Node test runner built-in. DESIGN.md CLI license and actual package license metadata need inspection.
- No fake build/test scripts, no runtime server, no CDN dependency, no catalogue or persistent storage. Build/test scripts come in R2.3/R2.4.

## Preliminary security review — release gate
| Source pin | Advisory | Candidate patched version / action |
|---|---|---|
| markdown-it 14.1.0 | CVE-2026-2327, CVE-2026-111758 | 14.3.3 covers these advisories; review all resolved dependencies |
| echarts 5.6.0 | CVE-2026-45249, Lines series tooltip XSS | 6.1.0 fixes advisory; regression required for six views/figure exports |
| katex 0.16.22 | CVE-2026-103923, trust restriction bypass requires prototype pollution | 0.18.2 fixes advisory; regression required for notes/math |
Advisories: https://github.com/advisories/GHSA-38c4-r59v-3vqw ; https://github.com/advisories/GHSA-gfr2-rv44-r23c ; https://github.com/advisories/GHSA-fgmj-fm8m-jvvx ; https://github.com/advisories/GHSA-238P-PMPM-9MQ7

Source rendering options (linkify:false, html:false, KaTeX trust:false, ECharts richText) reduce some relevant exposure; this is not proof of non-exploitability. Do not deploy vulnerable baseline assets. Review patched candidates, complete transitive audit, licenses, risk dispositions and rendering/regression tests before release. No automatic npm audit fix --force. A patched candidate is not a claim of zero vulnerabilities.

## Blocker and reproduction
Actual command: npm view echarts@5.6.0 version --fetch-retries=0 --fetch-timeout=8000
Actual result: EAI_AGAIN getaddrinfo registry.npmjs.org. Local npm cache unavailable. Thus cannot resolve registry metadata, generate authentic npm lockfile, run npm ci or npm audit in this environment. Do not manually fabricate integrity values or mark R2.2 complete. Registry version pages reviewed independently; this does not prove installation or full dependency compatibility.

On a network-enabled development machine using nvm, from target repository:
```bash
nvm install
nvm use
node -v
npm -v
npm install --package-lock-only --ignore-scripts --no-audit
npm ci --ignore-scripts
npm audit --json
npm ls --depth=0
```
Check exact Node/npm versions; if npm differs install the pinned npm with the selected Node environment before proceeding. Inspect package lifecycle scripts and licenses; if required scripts are identified, authorize individually and rerun installation appropriately. Review audit output (known findings may yield nonzero exit), document dependencies, integrity and remediation; commit genuine package-lock.json. Do not treat install with scripts disabled as proof all tools function. Verify Playwright and DESIGN.md CLI later. Run source parity tests on trusted synthetic data only.

## Acceptance
- package.json, .nvmrc, .npmrc: committed.
- Direct dependency versions pinned: configured.
- Authentic package-lock.json, npm ci, audit and license verification: BLOCKED / NOT RUN.
- Runtime test and build: not in R2.2.
- Next: R2.2 completion gate (generate lock and verify install), then R2.3. R2.6 cannot accept bootstrap before unresolved gate is addressed.

## Resolution (R2.3)
GitHub Actions run [46680018188](https://github.com/sci-research/hw-sec/actions/runs/46680018188) generated genuine lockfile, installed 111 packages and committed lockfile at 2d1d29d. npm audit completed with exit 1 (3 high, 1 moderate, 1 low); retain original blocker text as historical evidence, not current status. No release approval.
