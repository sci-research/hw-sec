"use strict";
// R4.1: independent, memory-only accepted catalogue state.
// No DOM, file I/O, network, storage, timers, or draft ownership.
const CatalogueState = (() => {
  function create(core) {
    if (!Array.isArray(core?.fields) || core.fields.length !== 37)
      throw Error("Canonical catalogue schema required");
    const fields = Object.freeze([...core.fields]);
    if (new Set(fields).size !== fields.length || fields.some(k => typeof k !== "string"))
      throw Error("Invalid canonical schema");
    const owned = new WeakSet();
    let rows = Object.freeze([]), revision = 0, session = 0;
    let source = Object.freeze({kind:"none",name:"No CSV loaded"});
    let checkpoint = null, lastExportRequestedRevision = null;

    function copyRows(input) {
      if (!Array.isArray(input)) throw Error("Catalogue rows must be an array");
      const result = Array.from(input, (row, i) => {
        if (!row || typeof row !== "object" || Array.isArray(row) ||
            Object.keys(row).length !== fields.length ||
            fields.some(k => !Object.hasOwn(row,k) || typeof row[k] !== "string"))
          throw Error("Invalid canonical record at index " + i);
        if (owned.has(row)) return row;
        const next = Object.freeze(Object.fromEntries(fields.map(k => [k,row[k]])));
        owned.add(next);
        return next;
      });
      return Object.freeze(result);
    }
    function snapshot() {
      return Object.freeze({
        rows, revision, session, source, loaded:source.kind !== "none",
        count:rows.length, checkpoint, lastExportRequestedRevision,
        dirty:checkpoint !== null && checkpoint.revision !== revision
      });
    }
    function requireRevision(expected) {
      if (expected !== revision) throw Error("Catalogue changed; refresh the operation.");
    }
    function requireLoaded() {
      if (source.kind === "none") throw Error("Open a CSV or create an empty catalogue first.");
    }
    function replace(input, descriptor, expected) {
      requireRevision(expected);
      const kind = descriptor?.kind, name = descriptor?.name;
      if (!["csv","new"].includes(kind) || typeof name !== "string" || !name.trim())
        throw Error("Invalid catalogue source");
      const next = copyRows(input);
      if (kind === "new" && next.length) throw Error("New catalogue must be empty");
      // Full open may contain semantic errors: the controller displays validation
      // findings and blocks invalid export. Do not silently normalize or drop rows.
      rows = next;
      source = Object.freeze({kind,name});
      session++;
      revision++;
      checkpoint = Object.freeze({kind:kind === "csv" ? "opened" : "new",revision});
      lastExportRequestedRevision = null;
      return snapshot();
    }
    function commit(input, expected) {
      requireRevision(expected);
      requireLoaded();
      // Semantic validation/confirmation remains with the caller (Catalogue.check,
      // import preview/apply). This layer enforces shape and atomic state changes.
      const next = copyRows(input);
      if (rows.length === next.length && rows.every((r,i) =>
          r === next[i] || fields.every(k => r[k] === next[i][k])))
        return snapshot();
      rows = next;
      revision++;
      return snapshot();
    }
    function markExportRequested(expected) {
      requireRevision(expected);
      requireLoaded();
      // Only full accepted catalogue download requests may call this method.
      // A browser download request is NOT evidence of durable disk persistence.
      checkpoint = Object.freeze({kind:"export-request",revision});
      lastExportRequestedRevision = revision;
      return snapshot();
    }
    return Object.freeze({snapshot,replace,commit,markExportRequested,requireRevision});
  }
  return Object.freeze({create});
})();
