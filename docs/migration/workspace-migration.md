# LTM-R3.4 — Paper Workspace, Notes & Tags Migration

Date: 2026-12-01. Pinned source e764dfd51c0f79a0eac2edf5e70caef7e0a9189c, read-only. [Manifest](source-to-target-manifest.md), [ADR-001](adr-001-csv-only-framework.md), [parity matrix](functional-parity-matrix.md).

## Module provenance
| Target | Source blob | Disposition |
|---|---|---|
| src/workspace/paper-workspace.js | 8551ad46b33304e1fa5a027cd0790069ddccbfe7 | UI wording only: Apply rather than Save; Applying; default session/export reminder; keep expected-value callback, draft/section isolation and errors. Target blob a39c2eb49345fec7e34b5b457e7e9566e0c0d766. Manager callback still R3.5/R4. |
| src/workspace/notes-renderer.js | 148dce9bb6246b89bf7bd75b4e8685f8768df27d | Exact verified blob, safe rendering options preserved |
| src/core/publication-tags.js | 4bb57328b353d5ccbe6034465936ca5eaaf10540 | Only config path and related help changed to config/publication-tags.yaml; parser/scope logic unchanged |
| src/config/publication-tags.yaml | replaced | version: 1; publications: []; no private definitions |
| src/templates/research-notes-template.md | 881c6a0e97953789caf2586c2a0c31d11cb8b746 | Exact verified blob, generic template |

Six independently editable fields, eight note sections, legacy V1/V2, section-level callback and independent drafts preserved. Renderer HTML disabled, external Markdown image replacement, safe link attributes and KaTeX trust:false remain; these controls are not proof baseline dependencies are secure. Config intentionally empty; manual stable IDs and unknown tag scope retained. No new persistence mechanism. No application files added to deployment allowlist.

## Test migration and additions
| Suite | Count | Adaptation |
|---|---:|---|
| paper-workspace.test.cjs | 5 | Paths, synthetic PDF URL, export baseline wording |
| publication-tags.test.cjs | 5 | Paths and generic sample labels |
| structured-notes.test.cjs | 6 | 4 original core cases; 2 packet tests retain assertions using four synthetic 5-row batches and one 20-key notes-only update packet |
| workspace-config.test.mjs | 2 | Mocked config load/path/unknown IDs; actual generic template eight IDs |
| workspace-harness.spec.mjs | 3 | Isolated browser injection of reviewed source modules and pinned renderer assets; one field apply/rejection, independent section drafts, safe renderer probe |

The original structured-notes source case "list/workspace use summary key and 50 percent column" is explicitly deferred to R3.5, because target manager/index do not yet implement the list. Restore adapted test against actual UI paths and check 50% width, summary key, display sections and heading. No silent skip. No original batch or real summary-update content copied. Tests use synthetic data only. Browser callback is a test-only in-memory harness, not actual manager/session integration; it does not establish full L/W/N/C parity.

Expected combined suite: 73 Node tests (55 prior + 18), 14 Python oracle, 5 Chromium (2 scaffold + 3 harness), 92 total. R3.5 restores deferred source test. Source coverage and full functional parity remain separate.

## CI blocker resolution attempt
Run [46686496960](https://github.com/sci-research/hw-sec/actions/runs/46686496960) failed because setup-python 3.12.12 had no Ubuntu 26.04 x64 binary. Build, Chromium scaffold and audit-report jobs succeeded; Node/Python tests skipped. Verified actions/python-versions versions-manifest.json lists Python 3.12.16 for Ubuntu 26.04 x64 (also 22.04/24.04). Updated CI exact pin to 3.12.16; validator logic unchanged. Actual success requires new run. [Combined R3.2–R3.4 run 46687640538](https://github.com/sci-research/hw-sec/actions/runs/46687640538), head a53640d360e860e905079f5d7e065a261127ada1; pending/in progress at initial check. No runtime acceptance claimed without actual logs. Known dependency audit findings, redistribution/license and existing Pages settings remain gates. No deployment approval or source modifications.

## Subsequent runner evidence
Combined R3.2–R3.4 [run 46687640538](https://github.com/sci-research/hw-sec/actions/runs/46687640538), job 142785989080: Python 3.12.16 setup and oracle installation succeeded, 73 Node tests passed (0 failed), including all Catalogue, Analytics source/golden, structured notes, tag and workspace unit tests; 14 Python oracle tests passed (0.438s). Actual unit/algorithm and independent validator gates for R3.2/R3.3 accepted. Browser harness job still in progress at this check; full UI/functional parity not claimed.

## R3.4 final browser acceptance
Run 46687640538 concluded success, 3/3 jobs. Job 142785989541 logs confirm 5 Chromium tests passed (2.3s), including all three isolated workspace/renderer harness cases. R3.4 module acceptance complete; manager integration remains R3.5/R4. Deferred summary/50% source test restored in R3.5.
