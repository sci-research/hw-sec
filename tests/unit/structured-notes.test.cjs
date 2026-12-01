"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const C=vm.runInNewContext(fs.readFileSync("src/core/catalogue-core.js","utf8")+"\nCatalogue;",{URL});
test("V1/V2 parse, virtual summaries and fenced headings",()=>{
 const a=C.noteTemplate({research_problem:"old",threat_model:"keep",evaluation_results:"~~~md\n## A. Summary\n~~~"},1);
 assert.equal(C.noteSections(a).length,6);assert.equal(C.noteDisplaySections(a).length,8);assert.equal(C.noteSummary(a),"");
 assert.equal(C.noteSections(C.noteTemplate()).length,8);assert.equal(C.noteSections("legacy"),null);assert.equal(C.noteSections(a+"\n## 1. Research Problem\n"),null);
 const b=C.replaceNoteSection(a,"summary","new");assert.ok(b.endsWith(a));assert.equal(C.noteSummary(b),"new");
 assert.throws(()=>C.replaceNoteSection(a,"threat_model","## Unexpected"),/heading/);
});
test("V1/V2 selective merge and preservation of missing sections",()=>{
 const a=C.noteTemplate({research_problem:"old",threat_model:"keep"},1),b=C.noteTemplate({summary:"new",ex_summary:"long",research_problem:"changed",threat_model:"keep"});
 assert.equal(C.noteDiff(a,b).length,3);const m=C.mergeNoteSections(a,b,["summary"]);assert.equal(C.noteSummary(m),"new");assert.equal(C.noteSections(m).find(p=>p.id==="research_problem").body,"old");
 const v1=C.noteTemplate({research_problem:"another",threat_model:"keep"},1);
 assert.equal(C.noteDiff(m,v1).length,1);assert.equal(C.noteSummary(C.mergeNoteSections(m,v1,["research_problem"])),"new");
 assert.throws(()=>C.mergeNoteSections(a,b,["limitations"]));assert.throws(()=>C.mergeNoteSections(a,b,["summary","summary"]));assert.throws(()=>C.mergeNoteSections("legacy",b,["summary"]));
});
test("CSV structured updates require explicit sections",()=>{
 const a={...C.blank(),bib_key:"a",title:"Example",entry_type:"manual",url:"https://example.org",notes:C.noteTemplate({research_problem:"old",threat_model:"keep"},1),evidence:"metadata"};
 const b={...a,notes:C.noteTemplate({summary:"new",research_problem:"changed",threat_model:"changed"})},p=C.importPreview(C.csv([b]),[a]);
 const out=C.applyImport(p,[a],[{line:2,action:"update",fields:["notes"],noteSections:["summary"]}]).rows[0];
 assert.equal(C.noteSummary(out.notes),"new");assert.equal(C.noteSections(out.notes).find(x=>x.id==="threat_model").body,"keep");assert.equal(out.evidence,a.evidence);
 assert.throws(()=>C.applyImport(p,[a],[{line:2,action:"update",fields:["notes"]}]),/explicit section/);
});
test("V2 to V1 import cannot delete summaries",()=>{
 const a={...C.blank(),bib_key:"a",title:"Example",entry_type:"manual",url:"https://example.org",notes:C.noteTemplate({summary:"keep",ex_summary:"keep too",research_problem:"old"})};
 const b={...a,notes:C.noteTemplate({research_problem:"new"},1)},p=C.importPreview(C.csv([b]),[a]);
 assert.throws(()=>C.applyImport(p,[a],[{line:2,action:"update",fields:["notes"]}]),/explicit section/);
 const out=C.applyImport(p,[a],[{line:2,action:"update",fields:["notes"],noteSections:["research_problem"]}]).rows[0];assert.equal(C.noteSummary(out.notes),"keep");assert.equal(C.noteSections(out.notes).find(x=>x.id==="ex_summary").body,"keep too");
});
test("list/workspace use summary key and 50 percent column",()=>{
 const js=fs.readFileSync("src/publications/manager.js","utf8"),html=fs.readFileSync("src/index.html","utf8"),work=fs.readFileSync("src/workspace/paper-workspace.js","utf8");
 assert.ok(js.includes("C.noteSummary(r.notes)"));assert.ok(html.includes('class="publication-table"><colgroup><col style="width:50%">'));assert.ok(work.includes("Catalogue.noteDisplaySections"));assert.ok(work.includes("p.heading"));
});
test("all four synthetic batch packets have eight sections and summaries",()=>{
 for(let n=1;n<=4;n++){const rows=C.parseCSV(fs.readFileSync("tests/fixtures/notes-batch"+n+".csv","utf8"));assert.equal(rows.length,5);for(const r of rows){assert.equal(C.noteSections(r.notes).length,8);assert.ok(C.noteSummary(r.notes));assert.ok(C.noteSections(r.notes).find(x=>x.id==="ex_summary").body);}}
});
test("synthetic summary update packet is notes-only with twenty unique keys",()=>{
 const p=C.parseImportCSV(fs.readFileSync("tests/fixtures/notes-summary-update.csv","utf8"));assert.equal(p.header.join(","),"bib_key,notes");assert.equal(p.entries.length,20);assert.equal(new Set(p.entries.map(x=>x.values.bib_key)).size,20);
});
