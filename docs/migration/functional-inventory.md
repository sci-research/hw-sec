# LTM-R1.2 — Functional Feature Inventory

> **Superseded target architecture:** Original source feature descriptions and early storage proposals are historical. F01.01 and F01.02 are removed; target behavior follows revised parity matrix. See [ADR-001](adr-001-csv-only-framework.md), [master plan](master-plan.md) and [functional parity matrix](functional-parity-matrix.md).

Audit: 2026-12-01. Source baseline [e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). See [R1.1](source-inventory.md). Static audit of HTML controls, JS handlers and core code; no runtime or test execution. Functional IDs below are stable migration acceptance references; preserve behavior unless explicitly approved. Storage adaptations target IndexedDB, not repository writes.

## Feature register

| ID | Feature | Required behavior / acceptance observation | Source anchor |
|---|---|---|---|
| F01.01 | Load default | Load canonical/default working catalogue; report source, record count, validation errors; no silent replacement of dirty state | manager.js:69,99–112 |
| F01.02 | Save default | Validate entire catalogue, persist snapshot, detect stale revisions, preserve changes made during save; browser persistence replaces HTTP writes | manager.js:113–131 |
| F01.03 | Open CSV | Replace working dataset only after confirmation of unsaved changes; distinct from merge import | manager.js:69–70 |
| F01.04 | Export all CSV | All records, not filtered subset; reject errors; confirm header-only export | manager.js:86 |
| F01.05 | Validation | Show errors and warnings, preserve schema and legacy compatibility | catalogue-core.js:24–72 |
| F01.06 | Dirty state | Track accepted changes, pending drafts, source name and record count | manager.js:6–12,65,408 |
| F01.07 | Navigation guards | Confirm destructive navigation, mode switches and unload; handle busy writes | manager.js:69,134,197,408 |
| F01.08 | Revision conflicts | Check expected version and field value; stale writes fail; preserve unrelated drafts | manager.js:113–129,164–187 |
| F02.01 | Publications table | Eight columns: Publication, Year, K, C, P, Category, Publication Tags, Actions | index.html; manager.js:45–50 |
| F02.02 | Summary | Render title + extracted structured summary; explicit missing placeholder | manager.js:46 |
| F02.03 | Width | Publication column 50% on desktop, responsive adaptation | index.html |
| F02.04 | Search | Case-insensitive substring in title, author, bib_key, DOI, concepts, journal, booktitle, year, publisher, notes, abstract | manager.js:19–25 |
| F02.05 | Filters | AND across K/C/P, P primary/any, year, category, evidence, publication type and tag scope; support unassigned values | manager.js:14–25 |
| F02.06 | Sorting | 12 modes: year/title/K/C/primary P/category, ascending and descending | index.html; catalogue-core.js:335 |
| F02.07 | Header sorting | Toggle direction, sync dropdown and aria-sort | manager.js:26–41 |
| F02.08 | Reset | Reset filters and default year descending/any P | manager.js:67 |
| F02.09 | Manual add | Blank record, article default, validated editor | manager.js:201–247 |
| F02.10 | Full edit | Grouped metadata and scientific fields, validation and cancel confirmation | manager.js:201–247 |
| F02.11 | Summary metrics | Total, filtered, primary P1, unclassified, core, reviewed/verified | manager.js:42 |
| F02.12 | Publisher / DOI | Safe HTTP(S) link, DOI preferred | manager.js:43,150–159 |
| F02.13 | Filtered export | Export same filtered sorted set | manager.js:71–85 |
| F02.14 | Remove | Explicit confirmation with reference-breakage warning | manager.js:50 |
| F02.15 | View/navigation | Open selected record in current filtered queue | manager.js:45–50,150–154 |
| F03.01 | DOI metadata lookup | Normalize and validate DOI; existing DOI opens existing editor; Crossref then DataCite; review before save | manager.js:266–269; catalogue-core.js:302–327 |
| F03.02 | Abstract lookup | Crossref/DataCite/OpenAlex/Semantic Scholar; verify returned DOI; provider provenance; tolerate unavailable data | catalogue-core.js:275–327; manager.js:248–265 |
| F03.03 | Network errors | 15-second request timeout, progress, stale dialog token protection, manual/BibTeX fallback | manager.js:266–269 |
| F03.04 | BibTeX file | Parse and preview entries without silent commits | manager.js:391–397 |
| F03.05 | BibTeX paste | Same parser and preview; explicit parse errors | manager.js:398–400 |
| F03.06 | BibTeX duplicate review | Exact key/DOI and similar-title candidates, within-batch warnings, review/add/merge/skip, preserve differing DOI versions, resolve multiple candidates manually | manager.js:402–407 |
| F03.07 | BibTeX merge | Fill missing citation fields; preserve existing scientific fields and review conflicts | catalogue-core.js:31–33; manager.js:402–405 |
| F03.08 | CSV file/paste merge | Require loaded target and no active drafts; 20 MiB input limit; separate from Open CSV | manager.js:272–373 |
| F03.09 | CSV preview | Add/update/skip/conflict, row errors and warnings, current/incoming field diff | manager.js:276–344; catalogue-core.js:97–137 |
| F03.10 | Safe defaults | All rows skipped initially; non-destructive fields preselected; explicit identity/evidence upgrade/overwrite/clear choices | manager.js:276–344 |
| F03.11 | Structured note merge | Select changed incoming note sections; unchecked sections unchanged | manager.js:324–332; catalogue-core.js:227–235 |
| F03.12 | Atomic import | Require explicit selections, reject stale preview, all selected changes applied as one working-state operation; cancellation no mutation | manager.js:374–389; catalogue-core.js:138–169 |
| F04.01 | Paper view | Title, authors, venue/year/type, abstract, provenance, metadata, classification, status, tags | manager.js:150–193 |
| F04.02 | Previous/Next/Back | Filtered or analytics drill-down queue, position, boundary disable, draft guard | manager.js:150–154,194–198 |
| F04.03 | Full PDF | Open valid saved HTTP(S) fulltext URL; disable invalid/missing link; edit link separately | manager.js:157–165 |
| F04.04 | Abstract retrieve | Review result in full editor; do not silently overwrite existing content | manager.js:166,248–265 |
| F04.05 | Full editor | Edit all metadata/scientific fields via grouped form; validation before accept | manager.js:201–247 |
| F04.06 | Partial save | Six fields: notes, concepts, basis, publication_tags, category, fulltext_url; isolated expected-value/revision check | paper-workspace.js:3–64; manager.js:167–187 |
| F04.07 | Draft/discard/status | Independent draft per field; save/discard, error/busy state, no unrelated draft loss | paper-workspace.js:7–64 |
| F04.08 | Concept chips | Add/remove, trim, deduplicate semicolon-separated values | paper-workspace.js:12–39 |
| F05.01 | Structured read | Expand/collapse eight canonical sections; default open Summary, Executive Summary, Research Problem | paper-workspace.js:65–114 |
| F05.02 | Section editing | Independent draft, edit, live preview, save/discard per section | paper-workspace.js:99–126 |
| F05.03 | Markdown source | Full source editing, preview and save/discard; confirm pending drafts before switching | paper-workspace.js:81–98 |
| F05.04 | Initialize/convert | Empty template or explicit legacy conversion; preserve legacy content in research_problem draft | paper-workspace.js:94–98 |
| F05.05 | Markdown and math | Markdown-it HTML disabled; KaTeX trust disabled; plain text fallback | notes-renderer.js |
| F05.06 | Note integrity | Preserve section IDs, fenced headings, unrelated sections and legacy format | catalogue-core.js:174–235 |
| F05.07 | Summary extraction | List summary updates from accepted notes, not drafts | catalogue-core.js:206; manager.js:46 |
| F06.01 | Classification domains | K01–K12, C01–C06, P1–P5, multiselect, sorted K/C, first P primary | catalogue-core.js:8,48–72; manager.js:203–237 |
| F06.02 | Category | core/supporting/background/unassigned | paper-workspace.js:27; catalogue-core.js:48–72 |
| F06.03 | Evidence | metadata/abstract/fulltext_reviewed/evidence_verified/unassigned; verified requires nonempty basis | catalogue-core.js:48–72 |
| F06.04 | Tag YAML | Parse configured IDs/names/colors and preserve unknown valid tags | publication-tags.js |
| F06.05 | Tag scope | Shared publications/analytics filter, configured and unconfigured choices | publication-tags.js; manager.js:55–64 |
| F06.06 | Tag placement | Tags under Classification, above Reading status; list chips and tooltips | manager.js:49,191 |
| F07.01 | Overview | Unique works, primary P1, core, classification/abstract/review coverage; types, priority, evidence, annual trends | analytics.js:102–125,412–448 |
| F07.02 | Trends | Dimensions K/C/P/concepts/publication type/category/all, annual/cumulative/relative, year window, series selection top 3/clear, inspect points | analytics.js:140–195 |
| F07.03 | Classification | K/C/P/category/evidence, counts or percent, code/count order, coverage and group drill-down | analytics.js:196–256 |
| F07.04 | Correlation | K×P/K×C/K×K/C×P/K×Year, count/corpus percent/row percent, unassigned toggle, show labels, table and cell drill-down | analytics.js:257–301 |
| F07.05 | Concepts | Top 10/20/30, minimum frequency and shared-work edge threshold, exact concept strings, frequency, graph node/edge inspection, count/Jaccard heatmap, top-five annual trends | analytics.js:356–411 |
| F07.06 | Publications | Top 10/20 venues, remaining/unassigned, types, abstract coverage, evidence, top-five venue trends, priority×evidence, group drill-down | analytics.js:302–354 |
| F07.07 | Global scope | Same filtered records and P matching as Publications; exclude unapplied drafts | manager.js:64; analytics.js:412–448 |
| F07.08 | Drill-down navigation | Inspect groups/cells/points via charts or selectors, open paper in matching queue | analytics.js:131–151,196–301,302–411 |
| F07.09 | Fallbacks | No-data/undefined-denominator states, accessible table/selectors, legacy distributions if no ECharts | manager.js:51–54; analytics.js |
| F07.10 | Lifecycle | Dispose old charts, responsive resize, maintain tab controls | analytics.js:7–27,412–448 |
| F07.11 | Report export | Active view CSV/JSON, copy statistics; settings, denominator, bib keys, generated timestamp; guard CSV formulas | analytics.js:35–51; analytics-core.js |
| F07.12 | Figure export | SVG and 3x PNG; caption, filtered N, P mode and embedded settings/metadata in SVG | analytics.js:52–82 |
| F08.01 | All vs filtered export | All CSV preserves full working catalogue; filtered CSV/BibTeX/JSON use same subset | manager.js:71–86 |
| F08.02 | BibTeX export | Exclude scientific/private fields, preserve citation metadata and extras; round-trip verification | catalogue-core.js:356–377 |
| F08.03 | CSV round-trip | Preserve 37 columns, multiline notes, quotes, Unicode and legacy schema upgrades | catalogue-core.js:13–30 |
| F08.04 | Record validation | Key/title/DOI-or-URL/entry type, duplicate checks, valid fulltext URL, KCP/category/evidence/tags/extra JSON, citation warnings | catalogue-core.js:48–72 |
| F08.05 | Privacy | No private corpus in public artifact by default; no credentials in static assets; export explicit | migration requirement |

Source anchors are relative to research/literature/ (analytics.js under analytics/). They are navigation aids, not line-by-line proof of runtime behavior.

## Canonical notes headings

summary = A. Summary; ex_summary = B. Executive Summary; research_problem = 1. Research Problem; threat_model = 2. Threat Model; proposed_mechanism = 3. Proposed Mechanism; evaluation_results = 4. Evaluation & Results; limitations = 5. Limitations; research_relevance = 6. Research Relevance.

## Scientific invariants

- Analytics counts unique works according to existing Catalogue.uniqueRows (case-insensitive bib_key; no automatic DOI-based collapse added). K/C/P can be multi-label; first P primary; percentages may exceed 100% in aggregate.
- Correlation means co-occurrence, not causal/statistical correlation. Undefined row denominator is not zero; empty cells do not establish research gaps.
- Concept strings are exact, no synonym merging. Graph minimum shared count filters edges, not matrix; retain isolated nodes. Jaccard = intersection / union. Missing years excluded from time series, gaps zero-filled.
- Abstract availability does not imply full-text review. Evidence status is recorded review level, not quality score.
- Export and analytics use accepted working changes, not unsaved editor drafts.

## Migration risk / deferred decisions

1. IndexedDB must replace server save semantics without false claims of repository persistence. Multi-tab conflict, durability and backup policy belong to R1.4/R4.
2. External DOI services may be affected by CORS, API keys, rate limits, service changes; live check belongs to R1.3. No keys embedded; retain manual/import fallback. Current functionality has not been verified live.
3. Browser chart export and clipboard require runtime checks; preserve SVG/PNG and clipboard failure messages. Do not equate missing dependency fallback with full functional parity.
4. No undocumented feature additions (GitHub sync, automatic synonym merging, changed classification or notes template) during migration.
5. Static UI audit only: no browser interaction, performance tests or complete algorithm-level proof yet. R1.5/R1.6 will map exact expected outputs and test cases.

## Acceptance
- [x] Enumerate all eight feature groups and source anchors.
- [x] Capture six analytics views and figure/report export.
- [x] Capture destructive-operation guards, import review and partial-save isolation.
- [x] Capture exact notes section IDs and scientific invariants.
- [ ] Execute regression tests and verify live browser behavior (later gates).

Next: LTM-R1.3 — Dependency & Runtime Audit.
