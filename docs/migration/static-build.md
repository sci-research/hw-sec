# LTM-R2.3 — Reproducible Static Build System

Date: 2026-12-01. R2.3 scaffold build accepted; application migration pending R3. ADR-001 governs data exclusion.

## R2.2 blocker resolved
Local Node 22.16.0/npm 10.9.2 still returned EAI_AGAIN for npm registry. Network-enabled GitHub Actions [run 46680018188](https://github.com/sci-research/hw-sec/actions/runs/46680018188) successfully verified Node 24.22.2/npm 11.19.1, generated genuine lockfile v3, ran npm ci --ignore-scripts and npm ls, installed 111 packages and committed lockfile ([2d1d29d](https://github.com/sci-research/hw-sec/commit/2d1d29da8bfd305a8455d9d27111e371a4e5af23)). Audit returned exit 1: 5 affected packages (3 high, 1 moderate, 1 low, 0 critical): @google/design.md and zod high (no npm auto-fix), markdown-it high (14.3.3), echarts moderate (6.1.0), katex low (0.19.1 suggested by audit). Keep compatibility pins for trusted synthetic tests, not release. Full license review and remediation/regression required before deployment. npm audit report artifact available from run (retention 7 days). Do not use audit fix --force. Install with scripts disabled does not validate CLI/browser binaries.

## Build
- npm run build -> scripts/build.mjs; requires exact Node and genuine lock, matches direct package versions/integrities and installed names/versions. No network inside build.
- scripts/static-assets.json explicitly permits src/index.html only at R2.3. R3 expands explicit application paths. No recursive src copy, CSV, BibTeX, PDF, source map, private data, fixtures or persistent storage.
- Copy pinned browser assets and KaTeX fonts; preserve package LICENSE/NOTICE files. Tabler core fallback only for 1.7.5: upstream MIT license from https://github.com/tabler/tabler/blob/4257ebcd1cd5494f71b84c485fd15749fc6d5f92/LICENSE (same source baseline deps.sh provenance); verify release attribution in full license review.
- Stage into temporary directory before replacing generated dist. Deterministic build-manifest.json lists paths, byte lengths, SHA-256 and lockfile hash; .nojekyll included. No timestamps. npm run verify:build checks manifest completeness, hashes, forbidden formats and symlinks. Allowlist/format checks reduce accidental leaks, not proof of no sensitive content in allowed files; content review required.
- npm run preview serves only dist at localhost:8080, supports /hw-sec/ prefix, GET/HEAD only; no Python or production server. Minimal HTML explicitly identifies scaffold, no data or application features yet.
- npm scripts wired; no deploy workflow. Current repository already has an automatic Pages build/deployment workflow observed in Actions; no Pages settings changed here. Verify existing publishing configuration and access policy before R11, ensure only approved dist is published (not repository root).

## Executed runner verification
[Run 46680523838](https://github.com/sci-research/hw-sec/actions/runs/46680523838), head 2f2a71a8ef14ccc62a78080f54d81d73eb763e54, success:
- npm ci from committed lock: PASS.
- Build + verify twice: 79 allowlisted assets including .nojekyll plus build-manifest.json, manifests byte-identical even with an unlisted synthetic CSV in src: PASS.
- Inject CSV in dist: verifier rejected as expected. Tamper index.html: rejected hash mismatch. Rebuild/verify PASS.
- Local prefix HTTP smoke: scaffold and ECharts asset 200; PUT 405; default catalogue 404: PASS.
- Manifest artifact uploaded. No Pages artifact published by this workflow.

Warnings: v4 GitHub Actions target deprecated Node 20 and runner forces Node 24; choose supported actions/pinned revisions during R2.5. Browser rendering, app tests, dependency upgrades/security gate and full license review pending. R2.4 test infrastructure next. The bootstrap lock job is one-time; no regeneration if a lock already exists, manual dispatch available; it uses a narrowly scoped commit job and non-force push. Remove write-capable bootstrap workflow after R2.5 if no longer needed.
