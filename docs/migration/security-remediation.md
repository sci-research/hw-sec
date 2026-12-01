# LTM-R3.8 — Security remediation and Pages preview

Date: 2026-12-01. User explicitly requested dependency remediation followed by actual homepage deployment; Pages screenshot confirms Source = GitHub Actions. [R3 baseline](baseline-regression-acceptance.md), [preview trigger](pages-preview-approval.md), [ADR-001](adr-001-csv-only-framework.md).

## R3.8a accepted
| Package | Previous | Verified pin |
|---|---|---|
| markdown-it | 14.1.0 | 14.3.3 (maintained v14 security fixes) |
| echarts | 5.6.0 | 6.1.0 (CVE-2026-45249 fix) |
| katex | 0.16.22 | 0.19.1 |
| @google/design.md | 0.4.0 | temporarily removed; bundled vulnerable Zod; reconsider fixed CLI in R5 |
| @tabler/core / @tabler/icons | 1.7.5 / 3.34.1 | unchanged |
| @playwright/test | 1.65.1 | unchanged |

No force audit fix, no changes to source scientific algorithms or UI. Candidate resolved with pinned Node/npm in isolated branch, genuine npm lockfile v3, 19 entries including root (previously 112), lock blob 75debde7501259e707989cf531a136b1e67f4c68. [Candidate run 46694528607](https://github.com/sci-research/hw-sec/actions/runs/46694528607) SUCCESS; zero known npm audit findings (all groups), 80 Node + 14 Python + 12 Chromium (9.7s) = 106/106 tests; 92 assets verified. Temporary write-enabled lock-generation workflow removed before [PR #1](https://github.com/sci-research/hw-sec/pull/1) squash merge 97e2500a9dbb151d05abad0e16adacd5fb2e1e1e, manifest and lock verified on main. Audit is a snapshot, not proof of absence of all vulnerabilities.

## R3.8b direct distribution review
Actual runner package metadata: Tabler Core, Tabler Icons, Markdown-it, KaTeX MIT; ECharts Apache-2.0. Five runtime LICENSE files and ECharts NOTICE present in verified dist. Upstream release LICENSE reviewed for ECharts 6.1.0, markdown-it 14.3.3, KaTeX v0.19.1 and Tabler Icons v3.34.1; Tabler Core 1.7.5 existing fallback provenance from R2. No application OSS license assigned. Direct notices and metadata verified; comprehensive bundled/transitive/font/license and ownership/redistribution review remains final release gate. User-requested public development preview is distinct from production acceptance.

## R3.8c/d deployment
[Pages run 46695153566](https://github.com/sci-research/hw-sec/actions/runs/46695153566) triggered by approved preview marker merge, head 97e2500a9dbb151d05abad0e16adacd5fb2e1e1e. No routine code push deployment. Reinstall lock, npm audit (all severities gate), full npm test, verify dist, upload only dist, Pages deploy via environment. Post-deploy verify real homepage markers, lockfile manifest and published asset sizes/hashes (except .nojekyll, excluded by standard Pages upload action). Separate manual workflow requires release_approved for formal release; do not equate preview with production approval. At initial check build job passed locked install and security gate; browser setup in progress; deployment and live verification not yet confirmed.

References: [ECharts advisory](https://github.com/advisories/GHSA-fgmj-fm8m-jvvx), [markdown-it releases](https://github.com/markdown-it/markdown-it/releases/tag/14.3.3), [KaTeX releases](https://github.com/KaTeX/KaTeX/releases/tag/v0.19.1), [DESIGN.md bundled Zod issue](https://github.com/google-labs-code/design.md/issues/184). After live preview check, return to R4; R11/R12 production gates remain.

## Final deployment evidence
Final Pages evidence: run 46695153566, build 142812973132 PASS (0 audit findings, all 106 tests PASS, 92 assets verified, artifact ID 15511273950); deploy 142813589966 PASS, reported URL https://sci-research.github.io/hw-sec/; verify-live 142813792654 PASS, log `Live application homepage verified; 91 published assets match manifest.` The .nojekyll hidden file is excluded by the standard upload action. All 3 jobs successful. Live user-requested development preview accepted, no claim of final production release. Next R4.1.
