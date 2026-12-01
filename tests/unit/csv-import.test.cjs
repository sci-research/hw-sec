"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const C=vm.runInNewContext(fs.readFileSync("src/core/catalogue-core.js","utf8")+"\nCatalogue;",{URL});
const record=(key,doi,title,extra={})=>({...C.blank(),bib_key:key,entry_type:"article",doi,title,...extra});
const corpus=()=>[record("a","10.1234/a","A sufficiently distinct title",{notes:"Old",publication_tags:"PUB-01",evidence:"metadata",fulltext_url:"https://example.org/a.pdf"}),record("b","10.1234/b","Completely unrelated work")];
const all=p=>p.changes.map(x=>x.field);
test("partial CSV preserves absent and empty fields, Unicode, multiline and quoted values",()=>{
 const rows=corpus(),before=JSON.stringify(rows),p=C.importPreview('\uFEFFbib_key,notes,concepts,publication_tags\r\na,"Tiếng Việt, ""quoted""\nline 2",MTD,\r\n',rows);
 assert.equal(p.counts.update,1);assert.equal(p.plans[0].protectedFields[0].field,"publication_tags");
 const r=C.applyImport(p,rows,[{line:2,action:"update",fields:["notes","concepts"]}]).rows[0];
 assert.equal(r.notes,'Tiếng Việt, "quoted"\nline 2');assert.equal(r.publication_tags,"PUB-01");assert.equal(r.fulltext_url,rows[0].fulltext_url);assert.equal(JSON.stringify(rows),before);
 assert.throws(()=>C.applyImport(p,rows,[{line:2,action:"update",fields:["publication_tags"]}]),/clear/);
 assert.equal(C.applyImport(p,rows,[{line:2,action:"update",fields:["publication_tags"],clearFields:["publication_tags"]}]).rows[0].publication_tags,"");
});
test("identity conflicts, aliases, title similarity and duplicate import targets",()=>{
 const rows=corpus();
 for(const source of ["bib_key,doi\na,10.1234/b\n","bib_key,doi\na,10.1234/new\n","bib_key,notes\na,x\nA,y\n","bib_key,doi,notes\na,,x\nalias,10.1234/a,y\n"]){const p=C.importPreview(source,rows);assert.ok(p.plans.every(x=>x.action==="conflict"));}
 const p=C.importPreview("bib_key,doi,notes\nalias,10.1234/a,new\n",rows);assert.ok(p.plans[0].requiresIdentityConfirmation);assert.throws(()=>C.applyImport(p,rows,[{line:2,action:"update",fields:["notes"]}]),/identity/);
 assert.equal(C.applyImport(p,rows,[{line:2,action:"update",fields:["notes"],confirmIdentity:true}]).rows[0].bib_key,"a");
 const s=C.importPreview("bib_key,entry_type,title,doi\nc,article,A sufficiently distinct title,10.1234/c\n",rows);assert.equal(s.plans[0].action,"add");assert.ok(s.plans[0].requiresIdentityConfirmation);assert.throws(()=>C.applyImport(s,rows,[{line:2,action:"add",fields:all(s.plans[0])}]),/identity/);
});
test("full schema, new records, evidence confirmation and atomic validation",()=>{
 const rows=corpus(),incoming=record("c","10.1234/c","A new publication",{evidence:"abstract",fulltext_url:"https://example.org/c.pdf"});
 const p=C.importPreview(C.csv([incoming]),rows),choice={line:2,action:"add",fields:all(p.plans[0])};
 assert.equal(p.plans[0].action,"add");assert.throws(()=>C.applyImport(p,rows,[choice]),/evidence/);
 assert.equal(C.applyImport(p,rows,[{...choice,confirmEvidence:true}]).rows[2].fulltext_url,incoming.fulltext_url);
 assert.throws(()=>C.applyImport(p,rows,[{...choice,fields:["bib_key"]}]),/validation/);
 assert.throws(()=>C.applyImport(p,[{...rows[0],notes:"Changed"},rows[1]],[choice]),/changed/);
 assert.equal(C.applyImport(p,rows,[{line:2,action:"skip"}]).rows.length,2);
 assert.equal(C.importPreview("bib_key,notes\nnew,x\n",rows).plans[0].action,"conflict");
 assert.equal(C.importPreview("bib_key,fulltext_url\na,javascript:alert(1)\n",rows).plans[0].action,"conflict");
});
test("malformed CSV and legacy abstract import",()=>{
 for(const source of ["bib_key,bib_key\na,a\n","bib_key,unknown\na,x\n","title\nx\n","bib_key,notes\na\n","bib_key,notes\na,\"x\n","bib_key\n"])assert.throws(()=>C.parseImportCSV(source));
 const fields=C.fields.slice(0,34),r=record("legacy","10.1234/legacy","Legacy paper",{extra_bib_fields:'{"abstract":"Original abstract","custom":"value"}'});
 const source=fields.join(",")+"\n"+fields.map(k=>'"'+r[k].replace(/"/g,'""')+'"').join(",")+"\n";
 const p=C.importPreview(source,[]);assert.equal(p.plans[0].proposed.abstract,"Original abstract");assert.equal(JSON.parse(p.plans[0].proposed.extra_bib_fields).custom,"value");
 assert.equal(p.plans[0].action,"add");
});
