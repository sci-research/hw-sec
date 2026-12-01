# LTM-R2.6 — Repository Bootstrap Acceptance

Date: 2026-12-01. Reviewed main: 3e51a0a57b89fbf2ff5204b6a360ca0e6a136be6, tree 7fb8ad739a81e4d609c60640fad9045626b726bc. Normative [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md), [AGENTS](../../AGENTS.md).

Decision: ACCEPTED — repository bootstrap for controlled development using synthetic inputs only. Not application parity, security approval, license clearance, public deployment approval, or release acceptance.

| Gate | Evidence | Result |
|---|---|---|
| R2.1 structure | Actual repository tree, src/core/publications/workspace/analytics/styles/config/templates, tests, scripts and docs | PASS scaffold |
| R2.2 dependencies | [run 46680018188](https://github.com/sci-research/hw-sec/actions/runs/46680018188); npm lockfile v3, blob 6bfbce7867d4601513f5d164d49c9992612a1ff5, 112 entries including root; 111 installed packages | PASS locked installation |
| R2.3 build | [run 46680523838](https://github.com/sci-research/hw-sec/actions/runs/46680523838); 79 allowlisted assets plus manifest, deterministic rebuild, CSV injection/tamper rejection, prefix preview and write denial | PASS scaffold |
| R2.4 tests | [run 46681559132](https://github.com/sci-research/hw-sec/actions/runs/46681559132); 6 unit + 2 E2E | PASS infrastructure |
| R2.5 CI | [run 46682648296](https://github.com/sci-research/hw-sec/actions/runs/46682648296); 3/3 jobs, pinned Node24 actions, read-only | PASS infrastructure |
| R2.6 consistency | Compare verified CI commit bdd8a015d566621b1707b7531aa5b25ae83935af to reviewed main: only four Markdown files changed; code, lock, CI, tests unchanged | PASS |

All four workflow conclusions rechecked via GitHub. CI is report-only for dependency findings, not security clearance. No new build or application test executed in R2.6; prior successful evidence verified against unchanged executable files.

## Frozen bootstrap contract

- Node 24.22.2/npm 11.19.1, exact seven direct package pins and genuine lockfile. Five browser libraries retained temporarily as compatibility baseline; two dev tools.
- npm ci --ignore-scripts; npm run build, verify:build, preview, test:unit, test:e2e, test. Build generated dist; explicit asset allowlist, deterministic SHA256 manifest, vendor notices, no network during build.
- Active workflow ci.yml; earlier bootstrap workflows retired. No new Pages deployment or settings changes.
- Source allowlist index.html only (scaffold); no functional application code yet. The only tracked CSV is synthetic fixture in tests/fixtures; no actual catalogue, BibTeX or PDF in reviewed tree. Synthetic fixtures excluded from dist. No default dataset or persistent storage.
- Keep source pinned to HWArch4MTD/research@e764dfd51c0f79a0eac2edf5e70caef7e0a9189c, read-only. No default data.

## Open risks and mandatory next gates

| ID | Finding | Action / gate |
|---|---|---|
| B01 | 5 npm affected packages (3 high, 1 moderate, 1 low), audit exit 1 | Remediate and rerun audit/regression before untrusted data use or release; baseline synthetic tests only |
| B02 | Full license/notice review pending, Tabler fallback provenance documented | Verify distribution rights and dependency notices before release |
| B03 | Source repository currently private; GitHub license metadata null; target public, Pages enabled | Before R3 public code copy, confirm intended publication scope and code redistribution authorization/licensing; inspect exact pinned files for sensitive content, private config, secrets and source rights. Null metadata does not establish absence of license. No private data in any commit. |
| B04 | Existing automatic Pages runs; Pages endpoint unavailable via connector, publishing source unverified | Verify settings and avoid publishing vulnerable or unreviewed application; require dist-only approved release before R11 |
| B05 | Branch protection/required checks unverified | Treat CI as verification, not enforced merge gate; review policy before release |
| B06 | Application tests, DESIGN.md, Firefox/WebKit, API compatibility not yet verified | R3–R10/R11 as specified by parity matrix |

Security/license and hosting blockers are not waived by this acceptance. Do not expose untrusted inputs to vulnerable compatibility libraries. Public target requires review before transfer of private-source code. Full source/data migration is not included in this phase.

## R3 proposed sequence
R3.1 — Source-to-target migration manifest and publication-scope review (approved code only, no private corpus or private tags; confirm code redistribution scope and license).
R3.2 — Catalogue core and source unit oracle.
R3.3 — Analytics core and golden parity.
R3.4 — Workspace, notes and tags modules.
R3.5 — Publications manager and HTML/CSS baseline integration (remove default-loading/write paths; no default data).
R3.6 — Static asset allowlist and integrated synthetic smoke tests.
R3.7 — Baseline regression acceptance. R4 finalizes CSV-only session lifecycle. R5 DESIGN.md precedes UI redesign.

Next: R3.1. No source modifications.
