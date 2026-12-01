# LTM-R1.5 — Analytics Algorithm Audit

Date 2026-12-01. Immutable baseline [e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). Governing architecture: [ADR-001 CSV-only framework](adr-001-csv-only-framework.md), supersedes prior IndexedDB/default data proposals. No private corpus required, no default data.

Scope: read complete analytics/analytics-core.js (blob 9215bd0098476c16a96de8a9d8d9cb931a61f9b2), scripts/literature/test_analytics.js (blob f9692401ac8f283f1218609ecda7cd90b84efdd0), relevant catalogue-core.js and analytics.js source. Static algorithm audit, not runtime execution. Preserve all 13 AnalyticsCore methods and existing scientific semantics in baseline migration; UI redesign separate.

## 1. Common input and invariants

Manager.filtered() applies tag scope, case-insensitive substring search, K/C/P filters (primary or any P), year/category/evidence/type and presentation sort. Analytics receives same accepted working rows, never unapplied drafts. No persistent storage dependence. Catalogue.uniqueRows: first occurrence of nonempty trimmed lowercase bib_key wins; blank keys remain distinct. Not DOI-based dedup. Validation forbids duplicate key/DOI before export. On invalid opened data, changing sort may change first duplicate winner; preserve behavior but show validation warning, do not imply valid statistics. N = unique filtered rows, G_x = works matching group x. Multi-label assignments differ from unique publication counts. Zero denominator -> null (display undefined), not 0. Do not silently alter scientific logic.

## 2. Algorithm contracts

| View / methods | Computation | Output / drill-down |
|---|---|---|
| Overview: overview | N, primary P1 (first raw P), core, complete K/C/P (at least one valid label each), partial (some but not all), unclassified (none), abstract nonblank, reviewed = fulltext_reviewed or evidence_verified. Coverage = count/N × 100 | n, primary, core, complete, partial, unclassified, abstract, reviewed, coverage, types/priority/evidence groups |
| Timeline: years, annual | inclusive min..max four-digit publication years converted to numbers then strings; zero-fill missing years; invalid/missing years counted separately. Annual total and core counts | years, total, core, unknown |
| Trends: trendLabels, trendOptions, trend, trendWorks | annual count per label/year; cumulative sum starting at selected start (not lifetime); relative = group-year count / all unique works in same filtered year ×100; null if denominator 0; options count all filtered rows including unknown year | years, totals, series{name,counts,values,matches}, unknown, inRange, n; cumulative drill-down unions matches from selected start through selected year |
| Classification: classification | K/C/P, category/evidence, valid labels only, unique labels per row; primary P = first raw label only; invalid/missing -> Unassigned. Coverage = assigned works/N ×100; assignments = sum of valid membership counts | groups with count, percent, matches; assigned, assignments, coverage |
| Correlation: correlation | K×P, K×C, K×K, C×P, K×Year. Count = intersection size; corpus percent = count/N ×100; row percent = count/row group size ×100; optional unassigned axes; year axis observed valid years only, not zero-filled | xs,ys,cells{count,percent,rowPercent,matches}, row/column totals, unknown counts |
| Publications: publicationAnalytics | venue precedence trimmed journal > booktitle > publisher > institution > Unassigned; exact strings, no alias merge; type, abstract presence, evidence, priority×evidence; annual venue series zero-fill | venue groups sorted count desc then localeCompare; UI top limit + other + unknown; top-five venue trends; matched papers |
| Concepts: conceptAnalytics | split semicolon, trim, drop blanks, deduplicate within publication; exact case-sensitive strings; rank by count desc then localeCompare; minFrequency then limit; all displayed nodes including isolates; pair count and Jaccard = intersection/(freqA+freqB-intersection); minPair applies to undirected edges only, not matrix | n,assigned,unassigned,distinct,all,nodes,cells,edges,years,timelines,unknownYears; node/edge/pair/year drill-down |
| Reports: report, reportCSV | analytics-report-v1; active view metrics and current settings; count, percentages, denominators, bib_keys where provided; CSV quote escaping + formula guard for string fields | CSV/JSON/clipboard; timestamp appended by UI; SVG + 3x PNG exported by UI |

Trends dimensions: all, k,c,p,concepts,publication_type,category. UI limits selected series to 12, default Top 3 with counts >0. Matrix uses intersection membership, not statistical correlation. K×K symmetry and diagonal = group count. Jaccard in [0,1], diagonal = 1 for displayed nonempty node. Empty matrix cells are not evidence of a research gap; edges do not imply causality. Abstract/evidence status does not imply quality or completed reading beyond recorded evidence.

## 3. Existing fixture and golden values (read from tests, not executed)

Existing test_analytics.js contains 14 node:test cases. Reuse unchanged initially (adjust paths only). Synthetic corpus a (2020, K01,C01,P1;P2,core,journal,abstract text,fulltext_reviewed), b (2022,K07,P2;P1,supporting,conference,blank abstract,abstract evidence), c (unknown year,evidence_verified), A (duplicate key of a). N=3.

| Golden ID | Expected |
|---|---|
| G01 | N=3, primary P1=1, core=1, complete=1, partial=1, unclassified=1, abstract=1, reviewed=2 |
| G02 | classification coverage=100/3%, abstract coverage=100/3%, reviewed coverage=200/3% |
| G03 | years=[2020,2021,2022], total=[1,0,1], core=[1,0,0], unknown=1 |
| G04 | trend P1 any annual=[1,0,1], primary annual=[1,0,0], relative=[100,null,100] |
| G05 | P1 cumulative selected 2021–2022=[0,1]; 2022 drill-down key b |
| G06 | P assignments=4; P1 any count=2, primary count=1; K assigned=2 |
| G07 | K07×P1 any count=1, corpus%=100/3, row%=100, keys=[b]; primary count=0 |
| G08 | K12×P1 count=0 and rowPercent=null; includeUnknown gives Unassigned×Unassigned=1 |
| G09 | Empty overview coverage, classification coverage, correlation corpus% are null |
| G10 | Concept fixture x(MTD;ISR;MTD,2020), y(MTD;ISR,2022), z(MTD;CFI,unknown), w(no concepts), X(duplicate). N=4, assigned=3, MTD count=3, ISR=2, CFI=1. MTD×ISR intersection=2, J=2/3, minPair=2 yields one edge, isolates retained |
| G11 | Publication fixture x(J,2020,core,metadata), y(Conf,2022,supporting,fulltext_reviewed), z(unknown), X(duplicate). N=3, J timeline [1,0,0], each single-valued distribution sums to 3, priority×evidence sum=3 |
| G12 | Report correlation K07×P1 row_percent=100, denominator=1, bib_keys JSON ["b"]; empty overview abstract percent=null |

Note synthetic algorithm fixture intentionally lacks some required citation fields/basis; it is not a valid CSV import fixture. Integration tests must use valid synthetic catalogue, no real/private records.

## 4. Audit findings and migration cautions

A01: Report statistics are not identical to the currently visible chart subset: trend legend/zoom not included in currentSettings; reports cover selected series and selected year range, not visual zoom. Classification and matrix report include multiple measures regardless of displayed one. Preserve explicit distinction and report settings; do not claim visual snapshot equivalence.
A02: Overview aggregate/group report rows have bib_keys=null and counts may have denominator=null; not every exported row has membership provenance. Preserve schema; enhancement separately.
A03: Unknown groups/invalid records have subtle differences: trendLabels filters invalid K/C/P before slicing primary; classification/correlation slice primary first then validate; overview stats groups raw values. Venue group in legacy Catalogue.stats lacks trimming unlike publicationAnalytics. On valid records no primary discrepancy. Add invalid-data golden tests; do not harmonize silently.
A04: years() accepts regex four digits but converts to numbers and back without padding; 0001 etc can produce axis labels mismatching original row.year. Year span up to 10000; guard performance and review validation separately, no silent year correction.
A05: uniqueRows first occurrence order; sort may change chosen invalid duplicate. Valid catalogue prevents duplicates. Keep validation visible.
A06: Concepts top-N and minimum frequency filter nodes; minPair filters edges only; Jaccard display toggle affects heatmap not edge width (shared count). Do not equate graph absence with zero co-occurrence.
A07: Existing suite primarily tests core; does not execute browser chart rendering, all matrix orientations, all six report views, CSV formula escaping, global-filter and export/reopen lifecycle. Add tests in R1.6/R10.
A08: Complexity: trend approximately O(N×S + Y×S) after buckets (membership processing additional); classification O(N×labels); correlation worst O(X×Y×N) plus stored matches; concept matrix worst O(M²×N) and matches storage, M displayed concepts; venue timeline O(N×Y). No benchmark run; avoid hard performance claims and keep existing UI limits, test synthetic sizes.

## 5. Regression expansion plan

- All five matrices (count, corpus%, row%, unknown on/off, primary/any), all seven trend dimensions, all three modes, exact drill-down bib_keys and empty/invalid dates.
- Golden report JSON records for all six views; CSV formula guard and null representation; ignore only generated_at for equality. Compare ordered groups/keys, count exact, floating point within 1e-9 absolute tolerance; no rounding before export.
- UI controls: filter scope same as table, legend/zoom vs export scope labels, chart clicks/selectors, ECharts unavailable fallback, SVG export metadata/PNG 3x, clipboard permissions.
- CSV-only lifecycle: first launch empty, no default request; Open valid synthetic CSV -> all six dashboards; accept a field/section edit -> recompute without other drafts; import -> updated scope; Export all CSV -> reopen -> same results; switch catalogue clears stale drill-down/selection as needed; no persistence after reload.
- Performance characterize synthetic N=283,1000,5000 with typical and worst-case concept cardinality, no promised thresholds until measurement.

## Acceptance

Complete static method inventory, formulas, output contracts, golden expectations and risk register. Existing 14 tests read but not executed; no PASS claim. Runtime, browser and parity gates pending. Source unchanged; target contains docs only, no private data. Next R1.6 Functional Parity Matrix, referencing ADR-001 and F01–F08 inventory.
