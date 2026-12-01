# HW-SEC — Literature Review Framework

Data-independent browser framework for scientific literature management, structured research notes and research analytics.

**Status:** application baseline integrated. R3 baseline accepted (106/106 tests passed). R3.8a dependency remediation accepted: zero known npm audit findings and 106/106 regression tests passed. [Live application development preview](https://sci-research.github.io/hw-sec/) deployed and verified (91 published assets match manifest); final production release acceptance remains separate.

Open user-selected CSV, edit/import, analyze and export updated catalogue. No default dataset or persistent browser/server database. Keep your own CSV backups; closing or reloading loses unexported changes.

- [Master plan](docs/migration/master-plan.md)
- [CSV-only architecture](docs/migration/adr-001-csv-only-framework.md)
- [Functional parity matrix](docs/migration/functional-parity-matrix.md)
- [R1 baseline acceptance](docs/migration/baseline-acceptance.md)
- [Implementation rules](AGENTS.md)
- [R2 bootstrap acceptance](docs/migration/bootstrap-acceptance.md)
- [R3 baseline regression acceptance](docs/migration/baseline-regression-acceptance.md)
- [Security remediation and Pages preview](docs/migration/security-remediation.md)
- [Application homepage](https://sci-research.github.io/hw-sec/)

## Preview the application locally

```sh
nvm use
npm ci --ignore-scripts
npm run build
npm run verify:build
npm run preview
```

Open http://127.0.0.1:8080/hw-sec/ with synthetic CSV while full session lifecycle acceptance is pending. Pages deployment uses `.github/workflows/pages.yml` (explicit preview trigger or manually approved release, security audit + regression required). Select GitHub Actions as the Pages source, not branch/Jekyll. Do not publish repository root or raw src/; only verified dist/.

Source baseline: [HWArch4MTD/research@e764dfd](https://github.com/HWArch4MTD/research/commit/e764dfd51c0f79a0eac2edf5e70caef7e0a9189c). Next: R4.1 Catalogue State Model.
