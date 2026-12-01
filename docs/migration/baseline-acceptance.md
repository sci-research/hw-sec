# LTM-R1.7 — Migration Baseline Acceptance

Date: 2026-12-01. Source pinned to [e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c), tree 4e0ad7618bd895a3afcfa97f371fd126c3a77b13. Reviewed target head before freeze e5323c63f11726a3b2a5f7c9bdad0835fef34ff3.

Decision: ACCEPTED — static migration specification only. Application implementation and runtime verification remain open.

| Step | Evidence | Status |
|---|---|---|
| R1.1 | [Source inventory](source-inventory.md), 99 manifest entries | Complete |
| R1.2 | [Functional inventory](functional-inventory.md), 73 IDs | Complete |
| R1.3 | [Dependency/runtime audit](dependency-runtime-audit.md) | Complete static |
| R1.4 | [Schema audit](storage-data-schema-audit.md), 37 fields, 65 source master records, three sampled batches | Complete static; old persistence proposal superseded |
| R1.5 | [Analytics audit](analytics-algorithm-audit.md), 13 methods, 14 existing tests, 12 golden groups | Complete static |
| R1.6 | [Parity matrix](functional-parity-matrix.md), 73 requirements, 60 scenarios | Complete specification |
| R1.7 | [Master plan](master-plan.md), [implementation rules](../../AGENTS.md), this acceptance | Complete specification |

## Executed consistency checks

Programmatically compared inventory and parity table from reviewed target main: 73 source IDs, 73 parity IDs, 73 unique parity IDs, zero missing or extra IDs, 59 PRESERVE, 12 ADAPT, 2 REMOVE; 60 test IDs, zero unresolved test references. Original target tree contained seven migration Markdown files only, not truncated. Explicit supersession notices added to R1.1–R1.4 to preserve historical observations without implementing obsolete storage proposals.

## Frozen architecture

[ADR-001](adr-001-csv-only-framework.md) normative: empty startup/reload, no default GET/save, no backend, no browser catalogue persistence; user-managed Open/Export CSV only. Preserve import, session partial apply, scientific classification, notes and all six analytics views and exports. No sample/default/master/batch CSV or private notes/tags in target repository or deployment. Synthetic fixtures only in tests, excluded from dist. Canonical 37 fields, legacy 34–36, no scientific algorithm change without separate approval.

## Remaining gates

| Gate | Status | Phase |
|---|---|---|
| npm install/lock/license/security audit | NOT RUN | R2/R3 |
| Source unit suite including 14 analytics tests | NOT RUN | R3 |
| 60 scenario runtime checks | NOT RUN | R4–R10 |
| Browser/export compatibility and benchmark | NOT RUN | R10 |
| Provider live CORS/auth/rate limit | UNVERIFIED | R11 |
| Organization Pages eligibility/access and approval | UNVERIFIED | R11 |
| Full 57-batch data scan | OUT OF FRAMEWORK SCOPE | user-managed data workflow |

Historical master aggregate and sample counts are not a migrated dataset; no verified aggregate batch count claimed. 73/73 is documentation coverage, not test PASS. No code or private corpus migrated, no deployment or source changes performed. R1 acceptance does not waive outstanding implementation gates.

GitHub multi-file tree operation failed; branch head was rechecked unchanged, then documentation written using individual commits. Next: R2 Repository Bootstrap.
