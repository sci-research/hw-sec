# LTM-R4.2 — Open CSV & New Catalogue

Date: 2026-12-01. [R4.1 model](catalogue-state-model.md), [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md). R4.1 accepted from run 46696264101: 93 Node, 14 Python, 12 Chromium, 119/119.

## Integration
CatalogueState now loads after Catalogue Core, before the manager. The state instance is the single authoritative accepted-state owner; manager's rows/dirty/loaded/sourceName/revision aliases are read-only projections assigned exclusively by syncState. Accepted rows and objects are frozen. No DOM, browser storage or network persistence introduced. Core scientific algorithms unchanged.

Open:
1. Explicit user file input; capture operation token and revision, set busy.
2. Read text; ignore superseded completion, require same revision.
3. Parse canonical or legacy CSV using Catalogue.parseCSV. Parse failures preserve current state.
4. Guard full editor and workspace drafts, confirm dirty replacement. Semantic errors retained with notice and export blocked (not silently repaired).
5. Atomically replace state; advance session/revision, set clean opened checkpoint, reset export history.
6. Invalidate pending CSV/BibTeX/DOI/abstract contexts and reset paper/editor/import state only after successful replacement; render current tab. Finally release busy only for current token.

New: explicit empty replace with source.kind=new, same guard and invalidation. Cold start source.kind=none is distinct from loaded zero-row CSV/new. Disable full export until initialized; allow header-only export with confirmation once initialized. Preserve existing first manual Add/DOI/BibTeX accepted record behavior (explicit accepted action initializes empty state then commits).

## Minimal compatibility changes advanced from R4.3–R4.5
Immutable rows cannot coexist with old in-place mutation paths. Route add/edit/remove, partial workspace apply and CSV merge through commitRows. Remap replaced record identity in current paper/queue without rebuilding workspace or dropping other drafts; stale original record rejects. Full export calls markExportRequested on captured revision, filtered exports unchanged. Preserve controller semantic validation and UI. BibTeX async file read now captures token/revision. Deeper edit, partial draft, export error/race and navigation guard verification still R4.3–R4.6; this is not complete lifecycle acceptance. Direct user UI disallows concurrent New during active read; superseded file reads ignored. Full file-size limits/NUL handling and comprehensive malformed/legacy interoperability remain R9.

## Verification
- Add model asset to allowlist and index; 15 application assets expected (93 total verified assets plus manifest); 17 HTML refs, 12 scripts. Adapt static CSV import contract to require commitRows with preview revision.
- Six E2E tests in tests/e2e/catalogue-open.spec.mjs: cold/new/header-only reopen, malformed CSV retains source/rows, dirty cancel and confirmed New, semantic invalid export blocked, delayed file read superseded, independent tabs/reload.
- All 119 previous tests retained. Expected combined suite 93 Node + 14 Python + 18 Chromium = 125. [Run 46696907683](https://github.com/sci-research/hw-sec/actions/runs/46696907683), head b8c9bfe2a5238fe9ce10aebc3e102a0e3ac4ae22; pending at initial observation. Require actual logs before R4.2 acceptance. No automatic preview deployment (R3.8 remains live).
- Next R4.3 edit/revision robustness and acceptance after CI; R4.4 draft/section isolation; R4.5 export semantics; R4.6 conflict/guards; R4.7 lifecycle regression; R4.8 final lifecycle acceptance. No redesign.
