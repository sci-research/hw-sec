# Browser application source

R2.1 directory scaffold; application files are not yet migrated.

- core/: catalogue parsing/validation, import/export, classification and shared in-memory state.
- publications/: list, filters, sorting, editing and import UI.
- workspace/: paper detail, independent field/section drafts, Markdown/math renderer.
- analytics/: original computation core, six views, chart theme and exports.
- styles/: design tokens and layout/components after DESIGN.md is established.
- config/: generic configuration only; no private publication tags.
- templates/: generic research-notes template only.

R3 establishes index.html, script order and DOM contracts from the pinned source. Keep classic script compatibility initially and adapt relative paths explicitly. Vendor assets will be generated from pinned npm packages during R2.3; no runtime CDN. No default CSV, persistent storage adapter or research data.
