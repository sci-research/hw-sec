# LTM-ADR-001 — Data-independent CSV framework

Status: accepted (user direction 2026-12-01). This decision supersedes persistence, default data, and corpus migration proposals in R1.1–R1.4; historical audit facts remain valid.

## Runtime contract

- GitHub Pages publishes application code, static vendor assets and generic schema/config/template only. No default, sample, master or batch catalogue CSV; no research notes, private tags or data copied to target repository/deployment. Generic test fixtures may exist under tests, excluded from dist.
- First launch/reload: empty session. No default GET, no Load Default or Save Default, no auto-seed, no catalogue IndexedDB, LocalStorage, backend or GitHub write.
- Open CSV is the explicit full catalogue input; Export all CSV is the only durable catalogue output. User manages the file and backups. Existing CSV/BibTeX merge import, DOI/abstract lookup, filtered exports, analytics reports/figures and classification/notes editing remain features, not additional persistence backends.
- Accepted changes are in working memory; unapplied drafts remain isolated. Partial Save applies selected field/notes section to working memory only; label clearly "Applied to session — export CSV to keep changes". Do not claim persisted or saved on disk. Keep dirty indicator, confirm destructive open/replacement and best-effort beforeunload; reload/tab close may lose unexported work. Export/download does not prove OS file write; report download prepared/requested, not verified durable storage.
- Preserve in-memory revision checks and stale import preview rejection. No cross-tab synchronization, generation/IndexedDB transaction or reload persistence requirement. Different tabs independent.
- No private corpus in repo or dist. Tag configuration may use generic definitions or user-supplied configuration; private labels excluded. All local CSV processing stays in browser; DOI lookup sends only requested DOI to metadata providers.

## Roadmap changes

- R4: In-memory Catalogue Lifecycle & CSV I/O (remove default HTTP GET/PUT/PATCH and storage adapter for persistent storage; session dirty/draft/import guards, explicit export).
- R9: CSV Interoperability & Round-trip Verification (canonical 37 fields, legacy 34/35/36, partial import, batch format compatibility on synthetic or authorized local data). No scientific corpus migration into target.
- R10: functional regression includes cold-start empty, no default requests, no browser catalogue persistence, dirty navigation and field isolation, export/reopen parity; removes IndexedDB quota/reload persistence/concurrency gates.
- R11: Pages static deploy allowlist, excludes catalogue files and tests; no public research data.
- All scientific calculation logic and existing non-storage features remain parity targets.

Use this ADR as controlling architecture when historical docs refer to IndexedDB, persistent storage, default catalogue or data migration. No implementation or deployment performed by this decision.
