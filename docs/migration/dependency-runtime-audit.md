# LTM-R1.3 — Dependency & Runtime Audit

> **Superseded target architecture:** IndexedDB, StorageManager, BroadcastChannel, persistent-storage tests and demo/default CSV deployment proposals below are superseded. Target runtime is session-only with explicit Open/Export CSV. See [ADR-001](adr-001-csv-only-framework.md), [master plan](master-plan.md) and [functional parity matrix](functional-parity-matrix.md).

Date: 2026-12-01. Source baseline: [e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). See [inventory](source-inventory.md) and [functional inventory](functional-inventory.md). Static source inspection plus current official documentation; no npm install, real-browser execution, HTTP Origin/CORS probes or deployed site tests performed.

## Runtime and build boundary

Browser-only application: HTML/CSS/classic deferred JavaScript, IndexedDB (planned), static YAML and optional approved demo CSV, ECharts/Markdown-it/KaTeX/Tabler. GitHub Actions runs Node.js/npm and publishes only dist/. No Python backend, no Node server in production. Python 3.10+ and bibtexparser 1.4.3 remain optional CLI/test oracle; original serve.py is not a runtime dependency. Prefer Node 24 LTS build/test baseline, lock toolchain and packages at R2 after installation verification. Local development uses a static HTTP preview server, not file://. No frontend API secrets.

## Exact asset manifest (source pins)

| npm package | Version | Source package asset | Published relative path |
|---|---|---|---|
| @tabler/core | 1.7.5 | dist/css/tabler.min.css | vendor/tabler/tabler.min.css |
| echarts | 5.6.0 | dist/echarts.min.js | vendor/echarts/echarts.min.js |
| markdown-it | 14.1.0 | dist/markdown-it.min.js | vendor/markdown-it/markdown-it.min.js |
| katex | 0.16.22 | dist/katex.min.js | vendor/katex/katex.min.js |
| katex | 0.16.22 | dist/katex.min.css | vendor/katex/katex.min.css |
| katex | 0.16.22 | dist/fonts/* (.woff2/.woff/.ttf) | vendor/katex/fonts/* |
| @tabler/icons | 3.34.1 | icons/outline/{layout-dashboard,chart-line,chart-bar,grid-dots,affiliate,books}.svg | vendor/icons/{same filenames} |

Preserve local assets with package-lock.json, npm ci, explicit allowlisted copy, include licenses/notices. Source vendor/.gitignore tracks only itself. Source install_ui.py checks npm SHA-512 and license; deps.sh works around Tabler archive license issue with separate upstream license and downloads pinned Tabler/ECharts from CDN without npm integrity verification. Verify actual package layout/license and lock integrity at build; if Tabler license missing, resolve upstream license for exact release rather than silently skip. Run npm audit and review advisories, document justified security updates separately from baseline. DESIGN.md CLI @google/design.md dev-only; pin verified version after npm resolution, lint DESIGN.md; no runtime dependency. No runtime CDN, no remote fonts or analytics telemetry by default.

## Dependency order

Styles: Tabler, manager, workspace, KaTeX, analytics (as existing HTML). Deferred classic scripts: catalogue-core.js -> ECharts -> chart-theme.js -> analytics-core.js -> analytics.js -> publication-tags.js -> markdown-it -> KaTeX -> notes-renderer.js -> paper-workspace.js -> manager.js. Maintain DOM IDs/event contracts until regression parity, then refactor. Manager initializes AnalyticsUI, renders, asynchronously loads PublicationTags, then default catalogue. AnalyticsCore uses Catalogue; AnalyticsUI uses ECharts and theme, opens workspace through callback. Do not convert scripts to modules without explicit import/export migration. Relative CSS, icon, font, YAML and CSV URLs must resolve under /hw-sec/ (and local root); no hardcoded root-relative assets. Use static preview with path prefix in CI. No SPA history routing requirement; use existing view state or hash if needed.

## Browser APIs and acceptance gates

| API/capability | Existing / new | Requirement |
|---|---|---|
| Fetch, Response.text/json, File.text, URL | existing | Same-origin static GET; provider requests cross-origin; no file:// dependency |
| AbortSignal.timeout(15000) | existing | Modern browsers; feature detect or AbortController timeout fallback |
| dialog.showModal, DOM, replaceChildren, optional chaining, Object.hasOwn, replaceAll, Map/Set | existing | Modern evergreen desktop browser baseline; test actual versions |
| Blob, object URL, download attribute | existing | CSV/BibTeX/JSON export; revoke URLs after use |
| SVG DOM, XMLSerializer, Image.decode, Canvas.toBlob | existing | Chart SVG + 3x PNG, preserve report metadata; explicit error for failed image export |
| navigator.clipboard.writeText | existing | HTTPS/secure context, user activation/permissions; downloadable CSV fallback |
| ResizeObserver | existing optional | Chart resize/dispose and tab changes; no listener leak |
| beforeunload | existing | Best-effort guard, not durability guarantee |
| IndexedDB | new | Transaction completion before success; unavailable/quota/abort/blocked/versionchange handled; no silent memory-only success |
| StorageManager.persist/estimate | new optional | Request persistent storage if available, handle denial; warn backups still required |
| BroadcastChannel | new optional | Multi-tab notification, revision conflict prevention must remain transactional without channel |

Test current stable Chromium/Firefox/WebKit desktop engines via pinned Playwright dev dependency, record exact tested versions; Chromium primary. Browser compatibility is design target not measured result. IndexedDB stores data by origin (scheme/host/port, not path); all public sci-research.github.io project pages share origin. Use dedicated DB name (hw-sec-literature) for logical namespace; this is NOT security isolation. For sensitive notes use dedicated origin (custom domain/subdomain or properly access-controlled site); if same-origin sibling sites cannot be trusted, do not use that origin for sensitive corpus. Browser storage not encrypted by app, not Git backup, not device sync; eviction, private mode, user clearing data, domain changes possible. Provide explicit backup/export and restore. Test reload, failed transaction, quota denial, concurrent tabs and empty first launch. Never overwrite local working data automatically on deployment.

## External metadata services

| Provider | Existing role | Endpoint | Official doc finding |
|---|---|---|---|
| Crossref | metadata + abstract | https://api.crossref.org/works/{encoded DOI} | public no auth; 5 req/s single-record public as of July 21 2026 |
| DataCite | metadata fallback + abstract | https://api.datacite.org/dois/{encoded DOI} | public no auth, Findable records only |
| OpenAlex | abstract fallback | https://api.openalex.org/works/https://doi.org/{encoded DOI}?select=doi,abstract_inverted_index | current docs allow basic keyless queries, budget/rate limits |
| Semantic Scholar | abstract fallback | https://api.semanticscholar.org/graph/v1/paper/{encoded DOI:...}?fields=externalIds,abstract | most endpoints public, shared throttling; some require x-api-key |

Source catalogue-core.js:275–327; manager.js:266–269. Current source performs sequential provider fallback, verifies returned DOI, records provenance, timeout 15s each. Metadata lookup requires Crossref or DataCite success; OpenAlex/S2 only abstract fallback. Preserve manual entry, BibTeX import and error messages. No public proxy or embedded shared credential. If needed user-supplied key design requires separate approval and review; no secret persisted by default. Handle HTTP 401/403/404/429, Retry-After when exposed, timeout, malformed or mismatched DOI, absent abstract and CORS failure without losing existing record. Do not send notes/catalogue to providers: only DOI lookup on explicit user action. No live CORS confirmation from target origin yet; provider docs establish auth policy, not successful browser requests. R1.3 runtime verification gate remains open until staging tests; test same public DOI against each provider with Origin from actual deployment, record status/headers and sanitized console result; mock failures in CI. Do not treat failed metadata lookup as app-wide failure, but preserve best-effort functionality and disclose provider limits.

## Security and deployment

Notes renderer: markdown-it html:false, linkify:false, external images disabled (text placeholder), link rel=noopener noreferrer, KaTeX trust:false/maxExpand/maxSize. Preserve these protections; notes image embedding is not an existing feature. Imported CSV/metadata should render as text; no raw HTML. Preserve safe link checks. Avoid third-party runtime script, telemetry and public corpus. Audit XSS fixtures and formula injection behavior; distinguish faithful master CSV from report CSV sanitization. Original server Host/origin checks, nosniff, ETag and write allowlist are replaced by static hosting + browser validation/transactions; do not claim equivalent server headers configurable on Pages.

GitHub Pages serves static artifacts. Private organization repo eligibility depends on plan (Team/Enterprise); Pages generally public unless supported Enterprise Cloud access control configured. Target plan/access control not verified. No enabling Pages or changing repo visibility in this audit. Build dist from explicit file allowlist; no references/, batch CSVs, master CSV, notes, tokens, .git, source maps containing data, or private tags configuration unless approved. Use safe demo/empty data. Actions permissions least privilege; deployment only after approved access policy. Verify URL base path, all assets HTTP 200, no missing fonts/scripts, no backend PUT/PATCH, clean console, no private content in artifact, no unauthorised outbound requests. Local preview can run without remote providers after assets are served; offline reload/PWA is not guaranteed and not in scope.

## Verification matrix

| Gate | Status |
|---|---|
| Source assets and dependency versions inventoried | STATIC VERIFIED |
| Source script order and relative URLs inventoried | STATIC VERIFIED |
| Browser API compatibility requirements documented | STATIC VERIFIED |
| Provider auth and Pages policies checked in official docs | DOC VERIFIED |
| npm ci, license and npm audit | NOT RUN — R2/R3 |
| Browser smoke and real CORS from staging origin | NOT RUN — R3/R10/R11 |
| IndexedDB transactions, reload, concurrent tabs | NOT IMPLEMENTED — R4/R10 |
| Pages plan and access/privacy policy | UNVERIFIED — R11 gate |
| Full regression and performance | NOT RUN — R10 |

Official references checked 2026-12-01:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/about-privately-published-github-pages-sites
- https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication
- https://community.crossref.org/t/refining-rest-api-limits-for-improved-stability-and-reliability/16137
- https://support.datacite.org/docs/rest-api
- https://help.openalex.org/api/authentication/
- https://api.semanticscholar.org/api-docs
- https://webflow.semanticscholar.org/product/api
- https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
- https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
- https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

R1.3 static audit completed, runtime acceptance pending as explicitly listed. Source unchanged. Next: R1.4 Storage & Data Schema Audit.
