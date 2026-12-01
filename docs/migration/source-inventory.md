# LTM-R1.1 — Complete Source Code Inventory

> **Superseded target architecture:** Source observations below are historical. R4 is now in-memory lifecycle and R9 CSV interoperability; no IndexedDB, default/demo CSV or corpus migration. See [ADR-001](adr-001-csv-only-framework.md), [master plan](master-plan.md) and [functional parity matrix](functional-parity-matrix.md).

Audit: 2026-12-01. Source: [HWArch4MTD/research@e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). Commit: `e764dfd51c0f79a0eac2edf5e70caef7e0a9189c`; tree: `4e0ad7618bd895a3afcfa97f371fd126c3a77b13`. Recursive Git tree response not truncated (870 entries). Source read-only. Target: sci-research/hw-sec, private and empty before this commit. This is an inventory baseline, not a migration or test execution.

## Scope and disposition

| Area | Count | Disposition |
|---|---:|---|
| research/literature tracked files | 23 | Preserve domain logic, redesign presentation |
| scripts/literature tracked files | 16 | Retain useful dev tooling, replace runtime server |
| test files (included in scripts) | 9 | Preserve regression cases and adapt paths/storage |
| references batch CSV | 57 | Private research input, not public deploy |
| references/references.bib | 1 | Citation source, not public deploy by default |

- index.html, manager.css, paper-workspace.css, analytics/analytics.css: redesign after functional baseline; preserve DOM/event contracts during initial migration.
- catalogue-core.js: preserve parsing, validation, normalization, deduplication, import preview/apply, BibTeX, structured notes, stats and sort.
- manager.js: preserve application behavior; isolate default CSV HTTP GET/PUT/PATCH, ETag/If-Match, dirty state, workspace drafts and metadata lookup.
- paper-workspace.js: preserve editing and independent partial saves; notes-renderer.js: preserve Markdown-it with HTML disabled and KaTeX trust disabled.
- publication-tags.js + publication-tags.yaml: preserve tag parsing, selection and scope semantics.
- analytics/analytics-core.js: preserve calculation semantics; analytics.js: retain six views, drill-down, chart lifecycle, reports; chart-theme.js: map styling to DESIGN.md.
- CSV + YAML + research-notes-template.md: preserve schema and content; documentation and classification/landscape definitions remain scientific references.
- scripts/literature/catalogue.py, merge_batches.py: optional offline/dev CLI; serve.py: replace runtime persistence with IndexedDB; deps.sh/install_ui.py: replace runtime asset setup with reproducible build. requirements.txt pins bibtexparser==1.4.3.
- README.md and source AGENTS.md: consult and adapt only applicable rules; do not copy unrelated research repository governance.

## Dependencies and runtime findings

| Dependency | Source pin | Action |
|---|---|---|
| markdown-it | 14.1.0 | Retain |
| katex | 0.16.22 | Retain JS, CSS and fonts |
| @tabler/core | 1.7.5 | Retain baseline then theme |
| echarts | 5.6.0 | Retain |
| @tabler/icons | 3.34.1 | Retain relevant SVG assets |
| bibtexparser | 1.4.3 | Dev-only |

F01: vendor only tracks .gitignore; runtime assets are generated locally. Use pinned npm lockfile and copy approved assets/licenses into static build; verify KaTeX font relative paths. No runtime CDN. Source deps.sh uses separate Tabler license download and pinned CDN downloads for Tabler/ECharts, unlike npm integrity-checked installer for other assets.

F02: manager.js uses GET/PUT/PATCH of literature-catalogue.csv, X-Catalogue-Write and If-Match. serve.py PATCH allowlist: notes, concepts, basis, publication_tags, category, fulltext_url. IndexedDB replacement must preserve validation, isolated updates, conflict detection, reload persistence and explicit export. No Python runtime.

F03: catalogue.py and JS test assert 37 fields; scripts README contains outdated 36-field statement. Treat code and schema header as authoritative, validate during R1.4. Do not change schema in migration.

F04: Node catalogue-core tests call Python for validator parity; preserve cross-language reference tests as dev-only or establish golden fixtures before removing dependencies. Test paths reference research/literature. Existing browser UI test checks static HTML/JS, not full browser E2E.

F05: source includes 57 batch CSV files under references, separate from default catalogue. Do not assume merged data is already in default CSV. Verify counts/duplicates and provenance at R9; do not publish private research data.

F06: private target repo, Pages not enabled at initial inspection. Verify plan/access policy before deployment. No publication of master CSV, notes or research gaps without approval.

## Existing test inventory (not executed)

Node: test_analytics.js, test_catalogue_core.js, test_csv_import.js, test_csv_import_ui.js, test_paper_workspace.js, test_publication_tags.js, test_structured_notes.js.
Python: test_catalogue.py, test_serve.py.
Baseline commands from root: node --test scripts/literature/test_*.js; python -m unittest discover -s scripts/literature -p 'test_*.py'. No PASS claims. Add browser end-to-end, IndexedDB reload/concurrency and GitHub Pages path smoke tests later.

## Master plan
R1 audit (R1.1 inventory; R1.2 feature inventory; R1.3 dependency/runtime audit; R1.4 storage/schema; R1.5 analytics algorithms; R1.6 parity matrix; R1.7 acceptance); R2 repository bootstrap; R3 baseline migration; R4 IndexedDB; R5 DESIGN.md; R6 publications UI; R7 workspace UI; R8 analytics UI; R9 data migration; R10 regression; R11 Pages; R12 acceptance/release.

## Immutable source manifest
Blob SHA is Git object identity, not SHA-256. All sizes are bytes. This table is generated from the pinned recursive Git tree; listing does not mean every file body was inspected. Scope includes both relevant folders, batch CSVs, bibliography and root governance/ignore files.

| Source path | Bytes | Git blob SHA |
|---|---:|---|
| `.gitignore` | 218 | `63e9632f994a231b04414a1572444a23c4e6c150` |
| `AGENTS.md` | 4117 | `327b04f39c00191d2c8e5d312e3d61ab1ea38495` |
| `references/batch1.csv` | 20650 | `e7bb9bd1d432194da1fff12a8a3a4b25ca95e26a` |
| `references/batch10.csv` | 20003 | `66a97004d8479fe5bc8506ca1a6d7e3954277f2d` |
| `references/batch11.csv` | 11322 | `3fb740d163acf5b7cf9b506d0e7440e286ab8cbe` |
| `references/batch12.csv` | 9975 | `7f8516f874429273b19f2436130dfb53d13c5614` |
| `references/batch13.csv` | 10948 | `d9be9538daf55ca4d74458b1fbbf6789619c4e11` |
| `references/batch14.csv` | 8684 | `46ac53558ec18a2dfc42418f939a3a3039d81602` |
| `references/batch15.csv` | 11724 | `671f647e66a49bad35740f85417b643f2777015a` |
| `references/batch16.csv` | 12712 | `1d76aa2e9fe37c80e037ebccd5a383a70870ad00` |
| `references/batch17.csv` | 13205 | `eac11e90850240e793367521265cdaf3bc75bdc8` |
| `references/batch18.csv` | 13922 | `4f42ae98c74713cbbcd7e507d8ba58764ba84388` |
| `references/batch19.csv` | 14153 | `6dc2dad6a75a46f45da7dfea8f5213d591f52228` |
| `references/batch2.csv` | 22845 | `10e352f9b7bf00c0bcccc486fbc665ccacf72186` |
| `references/batch20.csv` | 12588 | `be951f29aca07423c09d682422ffeb4aacd49eec` |
| `references/batch21.csv` | 12533 | `9b627ee4a5f7fb19d7bd06be8a1d797e12cb187e` |
| `references/batch22.csv` | 11888 | `6d1c8f4aeef3cd2dc6f70d1245f12a4fce1624ec` |
| `references/batch23.csv` | 15190 | `7612525f128b4b8016ff9d229d2e17144318d2e0` |
| `references/batch24.csv` | 13545 | `f939fbacc179b85b35d35197e47b95b579480297` |
| `references/batch25.csv` | 11167 | `33a6df7d980094c1a75b1fade286ac4eb4ef5630` |
| `references/batch26.csv` | 12517 | `3130ff664900f30e7a7d4ac059b7e08b687d857d` |
| `references/batch27.csv` | 12757 | `5c3d1c424f479235ac1a735d258515b603262ea6` |
| `references/batch28.csv` | 11983 | `ddaeea1d62deba024f6f06ca3903ea6a2d5ad262` |
| `references/batch29.csv` | 12451 | `b7ded7590cd5426382cca2e89ae8a23abd93b42d` |
| `references/batch3.csv` | 24233 | `dff3b457fb6793141d4db3dec78379a51f149ab1` |
| `references/batch30.csv` | 11739 | `5c7106a81958dde24d04fe7c21bcf0a472c8ac72` |
| `references/batch31.csv` | 14671 | `65d0dc4b0ee736988cd35e490c799cc3f5e312d4` |
| `references/batch32.csv` | 13922 | `cb2a1a5301a4a62ab032fa279af8343c59703fcb` |
| `references/batch33.csv` | 14562 | `06c303caf901b32f0704255660b9e8af96143c1f` |
| `references/batch34.csv` | 13352 | `ec604aa9a366aaa01c899254b396ea48241c7734` |
| `references/batch35.csv` | 13713 | `fbc808a2d2835bb7ee28c308da4339756211943e` |
| `references/batch36.csv` | 14882 | `5895a6490d4dd850f49770db8de7e61e6c1e3674` |
| `references/batch37.csv` | 14235 | `acc4ba2ed92147cc3c692a02a3d9b0f183451780` |
| `references/batch38.csv` | 14486 | `14cbc336180735452723dcdf1b1c5ade6fe234c8` |
| `references/batch39.csv` | 11687 | `b8e70992fbe96bebb8827a000c26e21615f43656` |
| `references/batch4.csv` | 25263 | `09eedbcae8157dc28c1167b0d05e828528796960` |
| `references/batch40.csv` | 13609 | `fa1b8e19e1cb3f21a3baffc330e7276067c6bcf9` |
| `references/batch41.csv` | 14727 | `99c9416d8c43844f71b546eb4fe38e578437747b` |
| `references/batch42.csv` | 13871 | `64f0c57fb19c9a9af61934234dcb690ad035b7ac` |
| `references/batch43.csv` | 13322 | `3ebce40da1e0648e0fe4098d014cef475636e976` |
| `references/batch44.csv` | 12410 | `0cd3e845587aea6b978427bf0e6b2534f1255250` |
| `references/batch45.csv` | 12582 | `4aa49991ccd8f4c63277d450b57c491b5d7930a3` |
| `references/batch46.csv` | 12598 | `ad9ec16bfe71b89a10102d3aaa1517045ca2e497` |
| `references/batch47.csv` | 13813 | `00026cc3e4726f6f9401274dae28c6ba134133d5` |
| `references/batch48.csv` | 13476 | `87693366ba87b9d22a1d9046ae7d97f2371fe0b3` |
| `references/batch49.csv` | 13446 | `424b5cb21c2f240ceed515d4387efb15efd72ab3` |
| `references/batch5.csv` | 20391 | `43f9be70743a864bf2d550926eda18cbf76f4d59` |
| `references/batch50.csv` | 13846 | `516e49df7ffc0a89dcd93ea0537c56c04e1051c7` |
| `references/batch51.csv` | 13367 | `f8960758a10cdcde6241c6e36742acd53529c830` |
| `references/batch52.csv` | 12440 | `4b77672e012538b10cd9404b855f6a40a329dc2a` |
| `references/batch53.csv` | 12631 | `0f3e5af4bf6802c5125797cc01b8de04cfb0c634` |
| `references/batch54.csv` | 12974 | `7b9bb4efb540ec132708b901b53a3e78bf8899db` |
| `references/batch55.csv` | 12878 | `847bb65d048ca9e9b36636158f6461d2cc7042fd` |
| `references/batch56.csv` | 12492 | `835484e8b14fc874d112a2e37940f574d097db9e` |
| `references/batch57.csv` | 10974 | `206c24e981d4473d3e00b8e6b99f1442ee819d5d` |
| `references/batch6.csv` | 20242 | `3b24c2e01e739d043c30517b786ee5f8f44dcfb2` |
| `references/batch7.csv` | 19907 | `04602a7762215765b679c063b1bc1fc5013176e7` |
| `references/batch8.csv` | 24233 | `0ec9d2a3c0259b16a15902dabd5e975aa827ffc2` |
| `references/batch9.csv` | 22010 | `36c2f2e5c7bc811fedfe709a53ef83e20c4037ee` |
| `references/references.bib` | 57867 | `f2bc777e372ae445277223a59e043750f1f1ca01` |
| `research/literature/README.md` | 1651 | `cc5e47f6730bd94bb59d65d9f7601fb169a5e07d` |
| `research/literature/analytics/analytics-core.js` | 14713 | `9215bd0098476c16a96de8a9d8d9cb931a61f9b2` |
| `research/literature/analytics/analytics.css` | 9547 | `2d9534bd0b18438e62870d5e8a7100b889cfd58b` |
| `research/literature/analytics/analytics.js` | 52800 | `d9409ac64838be14c05032fca5ed4b5aa336c56f` |
| `research/literature/analytics/chart-theme.js` | 912 | `aac21d47d97a658fc8a25b15bae01fe20a6cc824` |
| `research/literature/catalogue-core.js` | 33555 | `486f403c09369e801c9133941d8ea2a061f1c014` |
| `research/literature/classification-framework.md` | 14793 | `d44869b3ac60c3ccd3dcd71bd8fff38a6cf2c623` |
| `research/literature/index.html` | 18418 | `52de3bacf498744e0b9ae515a9473544563e26f7` |
| `research/literature/landscape-framework.md` | 9153 | `03eee869d74b4a9d5f14f34e28c821197aacae31` |
| `research/literature/landscape.md` | 563 | `97f649da9eca2386c4a58bfea3fa6fe93006e5c9` |
| `research/literature/literature-catalogue.csv` | 227484 | `659f58f68ace5f0d1b398fb1794b238ebad4de91` |
| `research/literature/literature-catalogue.md` | 15580 | `67c1f6c51220e05e72fbb86ff4ffe7ea3b6cb803` |
| `research/literature/literature-selection.md` | 6044 | `a44aa6a3dcbc94ad7706f2a30a47c7c795e8d7b4` |
| `research/literature/literature.md` | 680 | `1f76ac0fdf617b23270528eec3dfc76ba76cdc14` |
| `research/literature/manager.css` | 10816 | `b846ca189e5f18f785afbdd1d50876cae67a88a8` |
| `research/literature/manager.js` | 47141 | `e04e01bccf3d490834918d8a3a230ebe38114438` |
| `research/literature/notes-renderer.js` | 2436 | `148dce9bb6246b89bf7bd75b4e8685f8768df27d` |
| `research/literature/paper-workspace.css` | 2907 | `9f61431dce0389db645caf162d7ec8e574ec0735` |
| `research/literature/paper-workspace.js` | 12789 | `8551ad46b33304e1fa5a027cd0790069ddccbfe7` |
| `research/literature/publication-tags.js` | 7036 | `4bb57328b353d5ccbe6034465936ca5eaaf10540` |
| `research/literature/publication-tags.yaml` | 585 | `33aa68929defe0d145bb2772f6606f1267075c54` |
| `research/literature/research-notes-template.md` | 909 | `881c6a0e97953789caf2586c2a0c31d11cb8b746` |
| `research/literature/vendor/.gitignore` | 14 | `d6b7ef32c8478a48c3994dcadc86837f4371184d` |
| `scripts/literature/README.md` | 19148 | `c57a1e018189bd2cf80bbfb3743e1d4e0233c64d` |
| `scripts/literature/catalogue.py` | 14279 | `e9c746d389e698479f7566d57c0f24f9bd8d148f` |
| `scripts/literature/deps.sh` | 1331 | `a3f1ea83d856c351f4b35b2d4f0cd229185b5f6a` |
| `scripts/literature/install_ui.py` | 3836 | `db22586a8bb69bb747e1a9e9dcfa2fa99bd02677` |
| `scripts/literature/merge_batches.py` | 6132 | `bdccba40d94787403903a3485958467331db5738` |
| `scripts/literature/requirements.txt` | 20 | `1d48032223887387698df7ad89aca8f0621154c9` |
| `scripts/literature/serve.py` | 11198 | `ef01225563403dc9cce09bdb74341702771af526` |
| `scripts/literature/test_analytics.js` | 8805 | `f9692401ac8f283f1218609ecda7cd90b84efdd0` |
| `scripts/literature/test_catalogue.py` | 10379 | `c50413579df99c0677dab9fbeebbd4c710e47d0f` |
| `scripts/literature/test_catalogue_core.js` | 19926 | `53806503dccbcb8547df65a3af9b4264b547fd09` |
| `scripts/literature/test_csv_import.js` | 4288 | `9d2a7cbc7e4286b9350485b887df99d0fbd8f4cc` |
| `scripts/literature/test_csv_import_ui.js` | 2808 | `b49ef4bae735ed04b3d236b9d53302ac3a7b4913` |
| `scripts/literature/test_paper_workspace.js` | 3051 | `7a40aeeb09c32ec65980bb4bcc5ff77324db0f05` |
| `scripts/literature/test_publication_tags.js` | 2453 | `7ddc15e6959e536f54afcf12382a23c4c479ecaa` |
| `scripts/literature/test_serve.py` | 9368 | `13806d03f55df3bf433078b309c8cc1eed4a1780` |
| `scripts/literature/test_structured_notes.js` | 4431 | `0351ba4108c0c7f31c9ba7f887d5ed92858db8f7` |

## R1.1 acceptance

- [x] Pin source commit and tree; recursive tree not truncated.
- [x] Enumerate tracked app, script, test, and batch files with blob identities.
- [x] Identify external/generated dependencies from installation scripts.
- [x] Identify storage API and cross-language test coupling.
- [x] Classify initial migration dispositions.
- [ ] Detailed behavior/dependency/schema/algorithm audit (R1.2–R1.5).
- [ ] Execute tests and verify functional parity (later gates).

Limitations: source tree metadata and selected source bodies reviewed; no full execution, no binary vendor assets installed, no full line-by-line call graph, no catalogue record-level audit, no source or deployment changes. Next: LTM-R1.2 Functional Feature Inventory.
