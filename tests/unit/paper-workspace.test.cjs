"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const W=vm.runInNewContext(fs.readFileSync("src/workspace/paper-workspace.js","utf8")+"\nPaperWorkspace;",{});
test("independent draft saves preserve other drafts",()=>{
 const r={notes:"Old",concepts:"MTD",basis:"Section 1",publication_tags:"PUB-01"};
 const d=W.draft(r);d.set("notes","New");d.set("basis","Section 2");assert.equal(d.pending().join(","),"notes,basis");
 d.accept("notes","New");assert.equal(d.pending().join(","),"basis");assert.equal(d.get("basis"),"Section 2");assert.equal(r.notes,"Old");
 d.discard("basis");assert.equal(d.get("basis"),"Section 1");assert.equal(d.pending().length,0);
});
test("concept normalization is local and exact-case",()=>{
 assert.equal(W.normalize("concepts"," MTD;ISR;MTD; ;mtd "),"MTD;ISR;mtd");
 assert.equal(W.normalize("notes","  Line\n"),"  Line\n");
 assert.equal(W.normalize("publication_tags","PUB-01;OLD"),"PUB-01;OLD");
 assert.throws(()=>W.normalize("title","No"));
});

test("export baseline comparison retains unrelated pending catalogue changes",()=>{
 const baseline=[{bib_key:"a",notes:"Saved",basis:"Old"},{bib_key:"b",notes:"Old",basis:""}];
 const rows=baseline.map(r=>({...r}));rows[0].basis="Pending";assert.equal(W.differs(rows,baseline,["bib_key","notes","basis"]),true);rows[0].notes="New";baseline[0].notes="New";assert.equal(W.differs(rows,baseline,["bib_key","notes","basis"]),true);rows[0].basis="Old";assert.equal(W.differs(rows,baseline,["bib_key","notes","basis"]),false);
});

test("category draft is independent of notes and publication tags",()=>{
 const d=W.draft({category:"core",notes:"Old",publication_tags:"PUB-01"});d.set("notes","Draft");d.set("category","supporting");d.accept("category","supporting");assert.equal(d.pending().join(","),"notes");assert.equal(d.saved("category"),"supporting");assert.equal(d.get("publication_tags"),"PUB-01");d.set("category","");d.discard("category");assert.equal(d.get("category"),"supporting");
});

test("full-text URL draft preserves notes, concepts, tags and evidence",()=>{
 const r={fulltext_url:"https://example.org/old.pdf",notes:"Saved notes",concepts:"MTD",publication_tags:"PUB-01",evidence:"abstract"};
 const d=W.draft(r);d.set("notes","Draft notes");d.set("concepts","MTD;ISR");d.set("fulltext_url"," https://example.org/synthetic.pdf ");
 assert.equal(W.normalize("fulltext_url",d.get("fulltext_url")),"https://example.org/synthetic.pdf");
 d.accept("fulltext_url",W.normalize("fulltext_url",d.get("fulltext_url")));
 assert.equal(d.pending().join(","),"notes,concepts");
 assert.equal(d.get("notes"),"Draft notes");assert.equal(d.get("publication_tags"),"PUB-01");assert.equal(r.evidence,"abstract");
 d.set("fulltext_url","");d.discard("fulltext_url");assert.equal(d.get("fulltext_url"),"https://example.org/synthetic.pdf");
 d.set("fulltext_url","");d.accept("fulltext_url","");assert.equal(d.saved("fulltext_url"),"");assert.equal(d.pending().join(","),"notes,concepts");
});
