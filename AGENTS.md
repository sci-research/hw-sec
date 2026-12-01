# Implementation rules — hw-sec

Read [master plan](docs/migration/master-plan.md), [ADR-001](docs/migration/adr-001-csv-only-framework.md) and [parity matrix](docs/migration/functional-parity-matrix.md) before implementation. Read DESIGN.md before redesign once established in R5.

1. Source HWArch4MTD/research@e764dfd51c0f79a0eac2edf5e70caef7e0a9189c is read-only.
2. Static frontend only. No default/demo CSV, server persistence, catalogue IndexedDB/localStorage/sessionStorage or auto-restore.
3. Open/Export All CSV is durable interchange; accepted rows and drafts memory-only. Partial apply is not disk save. Protect dirty work and stale previews.
4. Preserve canonical 37 fields/order, legacy compatibility, K/C/P and evidence semantics and eight notes section IDs.
5. Preserve all six analytics views, 13 methods and scientific results. No unapproved algorithm changes; use golden tests.
6. No private corpus, notes, private tag configuration or credentials in target repo/dist. Synthetic test fixtures only, excluded from dist. DOI lookup sends requested DOI only.
7. Pin dependencies and licenses; no runtime CDN; relative project paths. Python optional dev tooling only.
8. Follow DESIGN.md for UI; preserve functionality, accessibility and responsive behavior.
9. Report actual tests, distinguish static acceptance from runtime PASS, track requirement IDs and limitations.
10. Do not enable Pages or change visibility before verifying access policy and deployment approval.
