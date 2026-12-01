# LTM-R1.6 — Functional Parity Matrix

Date: 2026-12-01. Source baseline [e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). Inputs: [R1.2 inventory](functional-inventory.md), [R1.3 runtime](dependency-runtime-audit.md), [R1.4 schema](storage-data-schema-audit.md), [R1.5 algorithms](analytics-algorithm-audit.md). [ADR-001](adr-001-csv-only-framework.md) is normative and supersedes all historical IndexedDB/default-data requirements.

Static specification, not test results. Preserve = behavior equivalent (UI redesign allowed); Adapt = same user goal with CSV-only semantics or privacy constraints; Remove = explicitly superseded default persistence, negative test required. All 73 stable IDs remain traceable, including removed requirements. Status of each test below is NOT RUN. No catalogue data in repository or deployment.

## Requirement matrix

| ID | Feature | Disposition | Target acceptance | Tests |
|---|---|---|---|---|
| F01.01 | Load default | REMOVE | No Load Default button, no auto-fetch or seed; startup/reload empty. | L01,D01 |
| F01.02 | Save default | REMOVE | No Save Default button or HTTP PUT/PATCH; only explicit full CSV export. | L02,D01 |
| F01.03 | Open CSV | ADAPT | Open full/legacy CSV only by user selection; cancel or parse failure retains current rows; confirm dirty/draft replacement; reset stale selection. | L03 |
| F01.04 | Export all CSV | ADAPT | Export all accepted rows in canonical order; exclude unapplied drafts; validate; confirm empty export; label download requested, not disk saved. | L04, X01 |
| F01.05 | Validation | PRESERVE | Show errors and warnings, preserve schema and legacy compatibility | L03,X02 |
| F01.06 | Dirty state | ADAPT | Show source name, accepted session revision, dirty/export-requested status and independent drafts; no persistence claims. | L05 |
| F01.07 | Navigation guards | ADAPT | Dirty navigation/replacement confirmation and best-effort beforeunload; reload starts empty; explain unexported work is lost. | L06 |
| F01.08 | Revision conflicts | ADAPT | In-memory revision and expected-value checks; stale import/editor result rejected. No ETag, generation or cross-tab persistence. | L07, I08 |
| F02.01 | Publications table | PRESERVE | Eight columns: Publication, Year, K, C, P, Category, Publication Tags, Actions | P01 |
| F02.02 | Summary | PRESERVE | Render title + extracted structured summary; explicit missing placeholder | P01,N06 |
| F02.03 | Width | PRESERVE | Publication column 50% on desktop, responsive adaptation | P02 |
| F02.04 | Search | PRESERVE | Case-insensitive substring in title, author, bib_key, DOI, concepts, journal, booktitle, year, publisher, notes, abstract | P03 |
| F02.05 | Filters | PRESERVE | AND across K/C/P, P primary/any, year, category, evidence, publication type and tag scope; support unassigned values | P03,A07 |
| F02.06 | Sorting | PRESERVE | 12 modes: year/title/K/C/primary P/category, ascending and descending | P04 |
| F02.07 | Header sorting | PRESERVE | Toggle direction, sync dropdown and aria-sort | P04 |
| F02.08 | Reset | PRESERVE | Reset filters and default year descending/any P | P04 |
| F02.09 | Manual add | PRESERVE | Blank record, article default, validated editor | P05 |
| F02.10 | Full edit | PRESERVE | Grouped metadata and scientific fields, validation and cancel confirmation | P05 |
| F02.11 | Summary metrics | PRESERVE | Total, filtered, primary P1, unclassified, core, reviewed/verified | P06 |
| F02.12 | Publisher / DOI | PRESERVE | Safe HTTP(S) link, DOI preferred | W03 |
| F02.13 | Filtered export | PRESERVE | Export same filtered sorted set | X01 |
| F02.14 | Remove | PRESERVE | Explicit confirmation with reference-breakage warning | P07 |
| F02.15 | View/navigation | PRESERVE | Open selected record in current filtered queue | W02 |
| F03.01 | DOI metadata lookup | PRESERVE | Normalize and validate DOI; existing DOI opens existing editor; Crossref then DataCite; review before save | I01 |
| F03.02 | Abstract lookup | PRESERVE | Crossref/DataCite/OpenAlex/Semantic Scholar; verify returned DOI; provider provenance; tolerate unavailable data | I02 |
| F03.03 | Network errors | PRESERVE | 15-second request timeout, progress, stale dialog token protection, manual/BibTeX fallback | I03,D03 |
| F03.04 | BibTeX file | PRESERVE | Parse and preview entries without silent commits | I05 |
| F03.05 | BibTeX paste | PRESERVE | Same parser and preview; explicit parse errors | I05 |
| F03.06 | BibTeX duplicate review | PRESERVE | Exact key/DOI and similar-title candidates, within-batch warnings, review/add/merge/skip, preserve differing DOI versions, resolve multiple candidates manually | I06 |
| F03.07 | BibTeX merge | PRESERVE | Fill missing citation fields; preserve existing scientific fields and review conflicts | I06 |
| F03.08 | CSV file/paste merge | ADAPT | Require opened or explicitly created in-memory catalogue, no active drafts, retain 20 MiB import limit; file and paste paths. | I04 |
| F03.09 | CSV preview | PRESERVE | Add/update/skip/conflict, row errors and warnings, current/incoming field diff | I07 |
| F03.10 | Safe defaults | PRESERVE | All rows skipped initially; non-destructive fields preselected; explicit identity/evidence upgrade/overwrite/clear choices | I07 |
| F03.11 | Structured note merge | PRESERVE | Select changed incoming note sections; unchecked sections unchanged | I07,N02 |
| F03.12 | Atomic import | PRESERVE | Require explicit selections, reject stale preview, all selected changes applied as one working-state operation; cancellation no mutation | I08 |
| F04.01 | Paper view | PRESERVE | Title, authors, venue/year/type, abstract, provenance, metadata, classification, status, tags | W01 |
| F04.02 | Previous/Next/Back | PRESERVE | Filtered or analytics drill-down queue, position, boundary disable, draft guard | W02 |
| F04.03 | Full PDF | PRESERVE | Open valid saved HTTP(S) fulltext URL; disable invalid/missing link; edit link separately | W03 |
| F04.04 | Abstract retrieve | PRESERVE | Review result in full editor; do not silently overwrite existing content | I02 |
| F04.05 | Full editor | PRESERVE | Edit all metadata/scientific fields via grouped form; validation before accept | P05 |
| F04.06 | Partial save | ADAPT | Apply one of six allowlisted fields to session only, validate and reject stale value; preserve other drafts; no backend/IndexedDB; newly accepted paper eligible immediately. | W04 |
| F04.07 | Draft/discard/status | ADAPT | Independent drafts/discard/error/busy; status Applied to session — export CSV to keep changes; no disk saved message. | W05 |
| F04.08 | Concept chips | PRESERVE | Add/remove, trim, deduplicate semicolon-separated values | W06 |
| F05.01 | Structured read | PRESERVE | Expand/collapse eight canonical sections; default open Summary, Executive Summary, Research Problem | N01 |
| F05.02 | Section editing | ADAPT | Save section applies only chosen section to working rows; preserve other note drafts; live preview; export needed. | N02 |
| F05.03 | Markdown source | ADAPT | Markdown source save applies only notes to session; explicit draft guard on mode switch; export needed. | N03 |
| F05.04 | Initialize/convert | PRESERVE | Empty template or explicit legacy conversion; preserve legacy content in research_problem draft | N04 |
| F05.05 | Markdown and math | PRESERVE | Markdown-it HTML disabled; KaTeX trust disabled; plain text fallback | N05,D02 |
| F05.06 | Note integrity | PRESERVE | Preserve section IDs, fenced headings, unrelated sections and legacy format | N02,N04,X02 |
| F05.07 | Summary extraction | PRESERVE | List summary updates from accepted notes, not drafts | N06 |
| F06.01 | Classification domains | PRESERVE | K01–K12, C01–C06, P1–P5, multiselect, sorted K/C, first P primary | C01 |
| F06.02 | Category | PRESERVE | core/supporting/background/unassigned | C02 |
| F06.03 | Evidence | PRESERVE | metadata/abstract/fulltext_reviewed/evidence_verified/unassigned; verified requires nonempty basis | C03 |
| F06.04 | Tag YAML | ADAPT | Generic YAML configuration only; preserve parser, valid unconfigured IDs and fallback; no private publication labels bundled. User-supplied configuration if implemented requires separate acceptance. | C04 |
| F06.05 | Tag scope | PRESERVE | Shared publications/analytics filter, configured and unconfigured choices | C05,A07 |
| F06.06 | Tag placement | PRESERVE | Tags under Classification, above Reading status; list chips and tooltips | C05,W01 |
| F07.01 | Overview | PRESERVE | Unique works, primary P1, core, classification/abstract/review coverage; types, priority, evidence, annual trends | A01 |
| F07.02 | Trends | PRESERVE | Dimensions K/C/P/concepts/publication type/category/all, annual/cumulative/relative, year window, series selection top 3/clear, inspect points | A02 |
| F07.03 | Classification | PRESERVE | K/C/P/category/evidence, counts or percent, code/count order, coverage and group drill-down | A03 |
| F07.04 | Correlation | PRESERVE | K×P/K×C/K×K/C×P/K×Year, count/corpus percent/row percent, unassigned toggle, show labels, table and cell drill-down | A04 |
| F07.05 | Concepts | PRESERVE | Top 10/20/30, minimum frequency and shared-work edge threshold, exact concept strings, frequency, graph node/edge inspection, count/Jaccard heatmap, top-five annual trends | A05 |
| F07.06 | Publications | PRESERVE | Top 10/20 venues, remaining/unassigned, types, abstract coverage, evidence, top-five venue trends, priority×evidence, group drill-down | A06 |
| F07.07 | Global scope | PRESERVE | Same filtered records and P matching as Publications; exclude unapplied drafts | A07 |
| F07.08 | Drill-down navigation | PRESERVE | Inspect groups/cells/points via charts or selectors, open paper in matching queue | A08 |
| F07.09 | Fallbacks | PRESERVE | No-data/undefined-denominator states, accessible table/selectors, legacy distributions if no ECharts | A09 |
| F07.10 | Lifecycle | PRESERVE | Dispose old charts, responsive resize, maintain tab controls | A10 |
| F07.11 | Report export | PRESERVE | Active view CSV/JSON, copy statistics; settings, denominator, bib keys, generated timestamp; guard CSV formulas | A11 |
| F07.12 | Figure export | PRESERVE | SVG and 3x PNG; caption, filtered N, P mode and embedded settings/metadata in SVG | A12 |
| F08.01 | All vs filtered export | PRESERVE | All CSV preserves full working catalogue; filtered CSV/BibTeX/JSON use same subset | X01 |
| F08.02 | BibTeX export | PRESERVE | Exclude scientific/private fields, preserve citation metadata and extras; round-trip verification | X03 |
| F08.03 | CSV round-trip | PRESERVE | Preserve 37 columns, multiline notes, quotes, Unicode and legacy schema upgrades | X02 |
| F08.04 | Record validation | PRESERVE | Key/title/DOI-or-URL/entry type, duplicate checks, valid fulltext URL, KCP/category/evidence/tags/extra JSON, citation warnings | X04 |
| F08.05 | Privacy | ADAPT | No catalogue CSV/default/sample/private tags in dist; no private data committed; no browser catalogue persistence, tokens or background upload. Synthetic fixtures only in tests. Explicit DOI lookup sends DOI only. | X05, D01 |

Counts: 59 preserve, 12 adapt, 2 remove, total 73. Preserved means required, not verified. Redesign is not a functional removal.

## Test register

| Test | Level | Scenario | Pass condition |
|---|---|---|---|
| L01 | E2E | Cold launch/reload | Empty workspace, all six analytics no-data states; no default catalogue fetch or seed; no auto restore. |
| L02 | Static + E2E | No server persistence | No Load/Save Default, no catalogue PUT/PATCH, IndexedDB, LocalStorage or sessionStorage writes; independent tabs. |
| L03 | Unit + E2E | Open CSV | Valid 37/36/35/34 opens; malformed header/row rejected; semantic invalid rows warn and block invalid export; canceled dirty replacement preserves data; replace clears stale selection. |
| L04 | Unit + E2E | Export lifecycle | Download full accepted CSV, exclude editor drafts, re-open exact ordered fields; header-only requires confirmation; do not claim OS persistence. |
| L05 | E2E | Session status | Dirty changes and draft flags distinct; source/count shown; record export revision only after download requested; later edits dirty. |
| L06 | E2E | Navigation guards | Cancel navigation and replacement with drafts; accept discard only after confirmation; best-effort unload warning; explicit reload loss. |
| L07 | Unit + E2E | Session revision | Stale field or async dialog/import result cannot overwrite newer working catalogue; tabs independent. |
| P01 | E2E | List table and summary | Eight columns, title and extracted A. Summary, no-summary placeholder. |
| P02 | E2E visual | Layout | Desktop publication width 50%, responsive table access, no clipped controls. |
| P03 | Unit + E2E | Search and filters | All baseline search fields, AND filters, primary/any P and unassigned; match exact expected keys. |
| P04 | Unit + E2E | Sort/reset | All 12 sort modes, headers sync aria-sort, stable tie-breaks/missing values, reset defaults. |
| P05 | E2E | Create/full edit | Validated manual add and full edit; invalid rejects; cancel no change; accepted edit dirty. |
| P06 | Unit + E2E | List KPIs | All six baseline metrics match same working/filter scope. |
| P07 | E2E | Remove | Confirm warning, cancel no change; accepted removal updates counts. |
| I01 | Mock + E2E | DOI metadata | Normalize, validate, existing DOI opens editor; Crossref/DataCite fallback, verify DOI, review before accept. |
| I02 | Mock + E2E | Abstract | Four provider fallback; provenance; missing, mismatch, no silent overwrite. |
| I03 | Mock + E2E | Provider failures | Timeout 15s, 401/403/404/429, CORS/network, malformed responses; manual fallback and cancellation safe. |
| I04 | Unit + E2E | CSV import input | File and paste, partial header bib_key/doi, 20 MiB limit, loaded/explicit empty target required, no draft conflicts. |
| I05 | Unit + E2E | BibTeX input | File/paste parser parity including nested braces/macros; invalid input rejects without mutation. |
| I06 | Unit + E2E | BibTeX merge | Exact key/DOI, similar warnings, within-batch candidates, conflicting versions separate, scientific fields retained. |
| I07 | Unit + E2E | CSV preview | Add/update/skip/conflict; all Skip; exact diff; absent vs empty; explicit identity/overwrite/clear/evidence confirmation, notes section selection. |
| I08 | Unit + E2E | Atomic apply | Reject stale preview and invalid combined candidate; no partial mutation; cancel unchanged. |
| W01 | E2E | Paper detail | All metadata, abstract/provenance, classification/tags/status, appropriate actions. |
| W02 | E2E | Paper queue | Previous/Next/Back and boundaries on list/drill-down queue, pending draft guard. |
| W03 | Unit + E2E | Safe links | Valid publisher/DOI and fulltext HTTP(S), invalid/missing PDF disabled, edit link without evidence change. |
| W04 | Unit + E2E | Partial apply | All six fields isolated, stale/invalid value rejected, accepted new paper eligible; other drafts unchanged; export/reopen verifies. |
| W05 | E2E | Independent drafts | Discard, save, busy and error states; session-only wording; other draft unaffected. |
| W06 | Unit + E2E | Concept chips | Add/remove/Enter, trim/deduplicate exact strings, semicolon representation. |
| N01 | E2E | Structured view | Eight exact headings/IDs, default three open, expand/collapse. |
| N02 | Unit + E2E | Section edit | Save one section, leave other drafts and fenced headings untouched, live preview. |
| N03 | E2E | Source mode | Markdown source edit/preview/apply/discard; mode-switch confirmation. |
| N04 | Unit + E2E | Legacy/template | Initialize empty or explicitly convert legacy preserving original content. |
| N05 | Unit + E2E | Safe rendering | Markdown tables/math/code, raw HTML disabled, external images disabled, KaTeX trust false, fallback text. |
| N06 | E2E | Summary refresh | List summary follows accepted note section, not unapplied draft. |
| C01 | Unit + E2E | KCP | K01–12/C01–06/P1–5, sorted unique K/C, ordered primary P, domain validation. |
| C02 | Unit + E2E | Category | Four states including blank, changing category doesn't change evidence/tags. |
| C03 | Unit + E2E | Evidence | Valid levels; verified requires basis; no implicit upgrade. |
| C04 | Unit + E2E | YAML tags | Generic config loads, malformed/missing config fallback, unknown valid tags retained. |
| C05 | E2E | Tag scopes/placement | Configured/unconfigured tags, same scope across list/analytics; below Classification above Reading status. |
| A01 | Golden + E2E | Overview | G01–G03,G09; all KPIs, distributions and timeline, empty state. |
| A02 | Golden + E2E | Trends | G03–G05; all 7 dimensions, three modes, range/12 series cap/Top3/Clear, missing-year and null handling, exact keys. |
| A03 | Golden + E2E | Classification | G06,G09; group count/percent, assignments/coverage, order, primary/any, exact keys. |
| A04 | Golden + E2E | Co-occurrence | G07–G09; all 5 matrices × 3 measures × primary/any × unknown on/off; exact counts/keys, diagonal/symmetry, null denominator. |
| A05 | Golden + E2E | Concepts | G10; frequency, exact case, node limit/threshold, isolates, graph edge threshold does not affect matrix, Jaccard, trends, drill-down. |
| A06 | Golden + E2E | Publications analytics | G11; venue precedence, top/other/unassigned, type/abstract/evidence, annual and priority cross-tab, exact keys. |
| A07 | E2E | Shared scope | List and all charts derive same filtered unique corpus, accepted edits/imports update, drafts excluded, reopen parity. |
| A08 | E2E | Drill-down | Click chart/cell/node/edge or selector yields exact matching bib_keys; paper queue navigation. |
| A09 | E2E | No-data/fallback | All views empty and denominator null shown distinctly from zero; ECharts unavailable fallback per source. |
| A10 | E2E | Chart lifecycle | Dispose/resize on tab/scope change; legend/zoom state per source, no duplicated chart controls. |
| A11 | Golden + E2E | Report export | G12 plus all six views, CSV/JSON/clipboard; settings, counts, denominator, keys where available; null/escaping/formula guard; visual zoom distinct from report scope. |
| A12 | E2E | Figure export | SVG with caption, N, P mode/settings and metadata; 3× PNG; handle clipboard/download/export errors. |
| X01 | Unit + E2E | Full vs filtered export | Same accepted sorted subset for filtered CSV/BibTeX/JSON, full export all rows; no data loss on reopen. |
| X02 | Unit + E2E | CSV schema round-trip | 37 fields, legacy v34–36, Unicode, CR/LF, quotes, multiline, extra JSON, preserve record order/DOI spelling. |
| X03 | Unit | BibTeX round-trip | Exclude 11 internal scientific fields; abstract retained; extras and citations semantically equal. |
| X04 | Unit + E2E | Validation | Required fields, duplicates, DOI/fulltext, domains/tags, extras, evidence basis, warnings; compare JS/Python oracle in dev. |
| X05 | Static + E2E | Data privacy | No bundled catalogue/default/demo/private data; no credentials/persistence/network upload; user DOI only; fixtures excluded from dist. |
| D01 | CI + staging | Static build / Pages | Pinned packages/licenses, no data/fixtures, relative /hw-sec/ paths, HTTP 200, no default request, no write API, no backend. |
| D02 | CI + E2E | Assets | Pinned ECharts, Markdown-it, KaTeX fonts, Tabler, icons; no runtime CDN; no missing assets, test browsers. |
| D03 | Staging | Live metadata | Probe four providers from actual origin; document HTTP/CORS/rate/auth outcomes; no secrets; mock failure suite required. |
| D04 | Benchmark | Scale | Synthetic 283/1000/5000 records and concept cardinality, report time/memory without invented threshold. |

60 planned test scenarios (each may expand to several cases); all pending. Reuse original seven JS and two Python test files as relevant; Python HTTP server tests are historical reference, not target runtime requirements. Adapt path references; retain Python validator as optional dev parity oracle. Existing 14 analytics tests and G01–G12 expectations from R1.5, not yet run. Synthetic fixtures only, valid full CSV fixture distinct from algorithm-only invalid/duplicate fixture. Compare canonical ordered field values, not CSV bytes; exact integer counts and matching keys, float absolute tolerance 1e-9, null distinct from zero. Ignore generated_at in deterministic report comparisons. Test report scope vs legend/zoom as documented. Do not fix A01–A05 scientific edge cases silently; document reproduction and get approval for behavior changes.

## Historical storage test supersession

R1.4 S06/S08/S09/S10/S11/S20 related to persistent save, IndexedDB revision/generation/quota/upgrade are replaced by L01/L02/L04/L07/W04; no reload persistence, no cross-tab concurrency protocol. S01–S05, S07, S12–S19 retained only where applicable to CSV-only semantics via X02/I07/I08/W04/L03/L04/C03/C04/X04. No IndexedDB code required. Dist does not include sample/default CSV. Cold-start empty is success, not failure.

## Acceptance gates by phase

| Phase | Gate |
|---|---|
| R2 bootstrap | Lock dependencies, CI skeleton, ADR-001 and matrix references |
| R3 baseline | Preserve existing core and UI contracts, synthetic test data outside dist, run source unit baseline |
| R4 in-memory lifecycle | L01–L07, W04–W05, I08, X05; no default GET/PUT/PATCH or browser persistence |
| R5–R8 design and UI | P/W/N/C/A cases; DESIGN.md lint, visual and responsive checks; preserve algorithms |
| R9 CSV interoperability | I04–I08, X01–X04, export/reopen parity; no private corpus migration |
| R10 functional regression | All applicable tests executed, existing+new unit/E2E, synthetic benchmark; zero unresolved critical defects |
| R11 Pages | D01–D03 and X05 staging smoke; verify hosting eligibility/access and no data; approved deployment |
| R12 release | Every required feature has evidence; removal checks pass; documented provider/environment limitations and user-approved exceptions only |

Release rule: 73/73 disposition coverage is a documentation metric, not functional PASS. All PRESERVE/ADAPT requirements must pass their applicable checks; REMOVE requirements pass only by absence of old behavior. A failed runtime test cannot be marked complete by a static audit; provider live constraints explicitly recorded and fallback tested. No source modifications, no app migration or test execution during R1.6.

Next: LTM-R1.7 — Migration Baseline Acceptance (review consistency, resolve stale historical requirements by ADR reference, freeze implementation gates).
