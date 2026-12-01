# LTM-R1.4 — Storage & Data Schema Audit

> **Superseded target architecture:** Sections 5–7 contain the superseded persistent-storage proposal and tests. Preserve schema and source observations; implement CSV-only lifecycle, in-memory partial apply and revised parity tests. No IndexedDB, generation, quota, cross-tab or reload persistence. See [ADR-001](adr-001-csv-only-framework.md), [master plan](master-plan.md) and [functional parity matrix](functional-parity-matrix.md).

Audit date: 2026-12-01. Immutable source [e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). Related: [inventory](source-inventory.md), [features](functional-inventory.md), [runtime](dependency-runtime-audit.md).

Status: static schema/storage audit complete; proposed IndexedDB contract for R4, not an implementation. No source changes or private corpus copied to target. Aggregate data only. No full validator/test execution.

## 1. Data contract (frozen)

Canonical ordered CSV header, verified against JS Catalogue.fields, Python catalogue.FIELDS, merge_batches.FIELDS and actual default CSV:

```csv
bib_key,entry_type,publication_type,author,title,year,journal,booktitle,doi,url,volume,number,pages,publisher,institution,organization,editor,edition,series,month,type,howpublished,eprint,archiveprefix,note,extra_bib_fields,k,c,p,concepts,category,notes,evidence,basis,abstract,publication_tags,fulltext_url
```

All 37 values are strings; empty is empty string, not null. Preserve original spelling, order, quoted commas, Unicode, embedded quotes, multiline CR/LF and whitespace. Do not normalize storage destructively. Keep source DOI spelling; canonicalize only for comparisons. CSV export uses existing Catalogue.csv; semantic round trip means equal ordered fields/records, not byte-for-byte identical serialization.

- Citation metadata: bib_key, entry_type, author, title, year, journal, booktitle, doi, url, volume, number, pages, publisher, institution, organization, editor, edition, series, month, type, howpublished, eprint, archiveprefix, note, abstract (25 fields), plus extra_bib_fields JSON (1).
- Internal scientific fields (11): publication_type, k, c, p, concepts, category, notes, evidence, basis, publication_tags, fulltext_url. Excluded from BibTeX export. Abstract IS exported; do not confuse with internal Research Notes.
- IndexedDB metadata never becomes a 38th CSV column; DB schema version independent of CSV schema.
- Validation: bib_key nonempty and safe syntax; title nonempty; supported entry type; DOI valid when present, otherwise nonempty URL; duplicate case-insensitive bib_key or normalized DOI forbidden; optional fulltext_url absolute HTTP(S) without credentials; extras JSON object string values only, no reserved/duplicate case-insensitive names. K01–K12, C01–C06, P1–P5, no duplicate labels; K/C sorted, P ordered primary-first. Category and evidence enumerations unchanged; evidence_verified requires basis. Publication tag IDs valid syntax and unique, unknown valid IDs retained. Concepts exact strings; workspace trims/deduplicates on explicit edit. Similar title is warning (threshold .93 in baseline), not automatic identity merge. Missing citation data/unclassified/nonstandard year warnings retained.
- Evidence states: empty, metadata, abstract, fulltext_reviewed, evidence_verified. Category: empty, core, supporting, background. Do not infer evidence from notes/abstract/fulltext_url.
- Preserve 8 structured note IDs and legacy notes via Catalogue core. Save section = replace only selected section in persisted notes, not all drafts. YAML publication-tags version 1; preserve existing IDs, labels and config error fallback. Existing config has four tag definitions.

## 2. Compatibility and import

| Input | Open CSV | Import CSV |
|---|---|---|
| exact ordered 37 columns | yes | yes |
| v36 (no fulltext_url) | yes | yes |
| v35 (no publication_tags/fulltext_url) | yes | yes |
| v34 (also no abstract) | yes, extract legacy abstract from extras if present | yes |
| partial header with bib_key or doi | no | yes, reviewed merge |
| unknown/duplicate columns | reject | reject |

Legacy missing fields filled with empty strings; preserve remaining extra BibTeX fields. Invalid/conflicting legacy abstracts rejected. Import distinguishes omitted column from present-empty; empty preserves existing unless explicitly cleared. Never auto-merge similar title. Exact key/DOI disagreement or multiple target matches are conflict; alias with matching DOI retains existing key, requires confirmation. Review all rows initially Skip, explicit overwrite/clear/evidence upgrade, section-level notes merge, snapshot stale check and whole proposed catalogue validation. Existing merge_batches.py expects exact 37-column header, sequential batch numbers, protects source/default output, reports duplicate IDs and missing keys; --strict rejects identity exceptions. Preserve as optional offline dev tool.

## 3. Actual source data observations

Master CSV Git blob 659f58f68ace5f0d1b398fb1794b238ebad4de91, 227484 bytes. Parsed with a separate read-only CSV parser; no record-level full validator execution.

| Metric | Count |
|---|---:|
| records | 65 |
| fields | 37 |
| row-width mismatches | 0 |
| duplicate case-insensitive key groups | 0 |
| duplicate normalized DOI groups | 0 |
| missing bib_key | 0 |
| DOI present | 48 |
| DOI missing | 17 |
| notes present | 65 |
| abstract present | 5 |
| fulltext_url present | 41 |
| category core | 51 |
| category supporting | 14 |
| evidence unassigned | 64 |
| evidence fulltext_reviewed | 1 |

57 numbered batch CSV files verified present (batch1–batch57); sampled actual files batch1 (5 rows: 3 metadata, 2 abstract), batch28 (5 abstract), batch57 (3 abstract). All three match exact canonical header and row width. Complete 57-file content scan attempted but tool-call limit prevented completion; no full batch record count/identity or overlap claim. Expected 283 from prior migration plan remains a target, not verified aggregate. references/phase1-summary-update.csv: 20 rows, exact partial header bib_key,notes, no width errors; import only, not Open CSV. Master CSV (65 records) is distinct from batch corpus; reconcile rather than overwrite. R9 must validate all batch contents, duplicate/alias conflicts, master overlap, counts and evidence before data import. No data changes made.

## 4. Existing storage semantics

manager.js: load default GET with writable and patch capability headers; Save default PUT with If-Match and X-Catalogue-Write, snapshot revision; Open CSV replaces working rows only with guard; full editor/Add/Remove/import accepted into memory, explicit Save default or export; partial field save uses expected field value, validates current row, PATCH if default writable; checks paper already persisted; updates persisted baseline only for that field; preserves unrelated unsaved catalogue changes. On read-only/local-file source partial save only updates memory. beforeunload protects pending drafts best-effort. serve.py: full snapshot SHA-256 ETag, explicit write headers, 20 MiB request/result limit, PATCH allowlist, exact key lookup, validation of entire persisted candidate, atomic temp-file replace, stale check before replace, 412 on stale, 409 missing/nonunique paper. Save empty requires explicit confirmation. Existing HTTP backend not migrated.

## 5. Proposed IndexedDB contract (R4)

Use single ordered snapshot per active catalogue for initial scale, rather than split records/store complexity. DB name hw-sec-literature; DB version 1. Object store catalogues, keyPath id; active ID default. Record envelope:
- id, schemaVersion=37 (CSV field count marker, not IndexedDB version), generation (unique dataset identity), revision (integer monotonically increasing within generation), rows (ordered canonical objects), sourceName, updatedAt, optional source provenance (nonsecret).
- Generation changes on explicit dataset replacement; prevents stale revision ABA. Do not silently reset generation on reload/deploy. Use crypto.randomUUID where available; no secrets.
- Separate settings store optional, never mixed with rows. Working catalogue snapshot is mutable; master CSV is explicit portable backup/exchange artifact. No automatic repository writes.

API proposal:
```ts
load(): Promise<Snapshot | null>
initialize(rows, sourceName): Promise<Snapshot> // only if absent
saveAll(rows, expectedGeneration, expectedRevision): Promise<Snapshot>
saveField(bibKey, field, value, expectedValue, expectedGeneration, expectedRevision): Promise<Snapshot>
replaceCatalogue(rows, sourceName, expectedGeneration, expectedRevision): Promise<Snapshot>
```

Preserve explicit Save Catalogue semantics: accepted full edit/add/remove/import changes remain working-state dirty until Save Catalogue, while explicit Partial Save commits only one field to persisted snapshot. New paper must be persisted by Save Catalogue first (clear guidance). Open CSV initially stages replacement; require confirmation and explicit Save Catalogue/replace before replacing persisted data. For first-run empty workspace initialize an empty valid snapshot or explicitly confirmed valid imported catalogue; demo CSV optional and never overwrites existing data. Invalid CSV can be staged for repair as existing UI allows, but cannot replace persisted valid snapshot. Preserve drafts on transaction failure or stale conflict; never show Saved before transaction.oncomplete.

For saveField: open readwrite transaction, read current snapshot, compare generation/revision, find exact bib_key exactly once, compare expected field value, enforce six-field allowlist and string/NUL restrictions, clone persisted rows, update one field only, validate complete candidate using Catalogue.check, then put incremented revision. No asynchronous network/other await within transaction after read; use IDB requests/callbacks or transaction-safe wrapper. Wait oncomplete; abort on validation, stale, quota or write errors. Update only that persisted field in in-memory baseline and recompute dirty against working copy; other accepted unsaved changes and workspace drafts remain untouched. For notes section, build new notes from saved value; compare expected notes. For saveAll: validate snapshot, compare expected generation/revision inside same transaction, commit all captured rows atomically, retain newer edits as dirty. Serialize same-tab operations; multi-tab strict revision mismatch blocks even unrelated updates until reconcile, matching conservative ETag baseline. BroadcastChannel optional for stale notice, never correctness mechanism.

20 MiB original CSV import/write cap proposed to preserve initially (measure UTF-8 byte count, not JS char count); clarify partial write resulting snapshot limit. Validate NUL at persistence boundary consistently, an explicit hardening proposal to test for compatibility. Error categories: VALIDATION, STALE_REVISION, MISSING_RECORD, STORAGE_UNAVAILABLE, QUOTA, ABORTED, BLOCKED_UPGRADE, SIZE_LIMIT; retain drafts and show next action. No automatic fallback claiming durable save. No automatic evidence updates.

## 6. Backup and restore

Full CSV backup from accepted working rows (exclude unapplied drafts), clear full/filtered distinction. Restore via Open CSV + preview counts/validation + explicit replacement; keep existing snapshot on cancellation/error. Never automatically replace based on deployed default CSV or build version. IndexedDB browser-local, origin scoped, not encrypted by app, not a repository backup/sync. Storage persistence request optional, denial communicated. Export backups before destructive change, domain change or DB upgrade. Private research corpus not in public deployment artifact. R9 data migration separate.

## 7. Acceptance tests (planned; not run)

| ID | Scenario | Expected |
|---|---|---|
| S01 | Canonical and legacy CSV round trip | 37 fields, identical values/order |
| S02 | Multiline notes, unicode, quotes, CR/LF | preserved |
| S03 | Invalid/duplicate header, rows, identity, extras | reject persist, retain draft |
| S04 | Partial import absent vs empty | no unintended overwrite |
| S05 | Structured notes merge | selected sections only |
| S06 | Save all then reload | accepted snapshot identical |
| S07 | Save field with other dirty fields/notes drafts | exactly selected field persisted |
| S08 | New paper partial save before full save | explicit guidance, no orphan write |
| S09 | Two tabs same revision | one commits, stale writer rejected |
| S10 | Replaced generation, old writer | reject even if revision same |
| S11 | Quota, abort, denied storage | no false success or data loss |
| S12 | Open invalid CSV, cancel replacement | saved snapshot unchanged |
| S13 | Empty catalogue confirmation | explicit acceptance only |
| S14 | Deploy/reload | no silent reseed |
| S15 | Backup/export/restore | full record count and field equality |
| S16 | Evidence verified basis clearing | reject |
| S17 | Unknown tag, DOI spelling, P order | preserved |
| S18 | 20 MiB limit and NUL policy | explicit rejection, no mutation |
| S19 | Import stale preview, concurrent writer | no partial commit |
| S20 | Legacy migration/DB upgrade blocked | no destructive reset |

R1.4 static acceptance: confirmed schema, master aggregate audit, sample batch and partial update format, source storage contract, IndexedDB proposal and test gates. Full batch validation deferred to R9; storage implementation R4; regression R10. Next R1.5 — Analytics Algorithm Audit.
