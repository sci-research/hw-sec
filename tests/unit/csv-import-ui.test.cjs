"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const html=fs.readFileSync("src/index.html","utf8"),js=fs.readFileSync("src/publications/manager.js","utf8");
test("CSV input controls have unique DOM IDs and are distinct from Open CSV",()=>{
 for(const id of ["importCsv","pasteCsv","csvImportFile","csvPasteDialog","csvPasteForm","csvPasteText","csvPasteStatus","cancelCsvPaste","csvPreviewDialog","csvPreviewSource","csvPreviewSummary","csvPreviewRows","closeCsvPreview","applyCsvImport","csvApplyStatus"]){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
  assert.ok(js.includes('"'+id+'"'),id);
 }
 assert.ok(html.includes('id="csvFile"'));assert.ok(html.includes('id="importDialog"'));
});
test("CSV preview and explicit apply share engine without persistence",()=>{
 const code=js.slice(js.indexOf(" // CSV input is independent"),js.indexOf(" function previewBib"));
 assert.ok(code.includes("C.importPreview(text,rows)"));
 assert.ok(code.includes('previewCsv(text,file.name)'));
 assert.ok(code.includes('previewCsv($("csvPasteText").value,"Pasted CSV")'));
 assert.ok(code.includes("revision!==start"));
 assert.ok(code.includes("workspace?.pending().length"));
 assert.ok(code.includes("C.applyImport(preview,rows,choices)"));
 assert.ok(!code.includes("fetch("));
 assert.ok(!code.includes("innerHTML"));
 assert.ok(code.includes("commitRows(result.rows,csvPreviewState.revision)"));assert.ok(code.includes("csvPreviewState.revision!==revision"));assert.ok(code.includes('action:"skip"'));assert.ok(!code.includes("defaultTag="));assert.ok(!code.includes("diskRows="));
 new Function(js);
});

test("selection defaults and explicit confirmation guards",()=>{
 const start=js.indexOf(" function csvChoice("),end=js.indexOf(" function refreshCsvSelection(",start);
 const {csvChoice,csvSelectionReady}=new Function(js.slice(start,end)+"\nreturn {csvChoice,csvSelectionReady};")();
 const p={line:2,action:"update",requiresIdentityConfirmation:true,changes:[{field:"notes",requiresConfirmation:true},{field:"concepts",requiresConfirmation:false},{field:"evidence",requiresConfirmation:true,evidenceUpgrade:true}],protectedFields:[{field:"publication_tags"}]};
 const c=csvChoice(p);assert.equal(c.action,"skip");assert.deepEqual(c.fields,["concepts"]);assert.ok(csvSelectionReady(p,c));
 c.action="update";assert.ok(!csvSelectionReady(p,c));c.confirmIdentity=true;assert.ok(csvSelectionReady(p,c));
 c.fields.push("evidence");assert.ok(!csvSelectionReady(p,c));c.confirmEvidence=true;assert.ok(csvSelectionReady(p,c));
 c.fields.push("publication_tags");assert.ok(!csvSelectionReady(p,c));c.clearFields.push("publication_tags");assert.ok(csvSelectionReady(p,c));
 assert.ok(!csvSelectionReady({...p,action:"conflict"},c));
});
