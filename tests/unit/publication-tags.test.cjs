"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const T=vm.runInNewContext(fs.readFileSync("src/core/publication-tags.js","utf8")+"\nPublicationTags;",{});
const sample='version: 1\npublications:\n  - id: PUB-01\n    name: "Synthetic: Group"\n    color: "#206bc4"\n    venue: Example Journal\n  - id: PUB-02\n    name: Second\n';
test("config and defaults",()=>{const a=T.parse(sample);assert.equal(a.length,2);assert.equal(a[0].name,"Synthetic: Group");assert.equal(a[0].color,"#206bc4");assert.equal(a[1].description,"");assert.equal(T.parse("version: 1\npublications: []\n").length,0);});
test("reject invalid config",()=>{for(const s of [sample.replace("PUB-02","PUB-01"),sample.replace("#206bc4","red"),sample.replace("version: 1","version: 2"),sample.replace("name: Second","bad: Second"),sample.replace("name: Second","name: &anchor")])assert.throws(()=>T.parse(s));});
test("unconfigured IDs are preserved",()=>{const a=T.choices("PUB-01;OLD-VALID",T.parse(sample));assert.equal(a.selected.join(";"),"PUB-01;OLD-VALID");assert.equal(a.unknown.join(";"),"OLD-VALID");});
test("configuration fetch failure is explicit",async()=>{assert.equal(await T.load(async()=>({ok:true,text:async()=>sample})),"ready");assert.equal(T.snapshot().entries.length,2);assert.equal(await T.load(async()=>({ok:false,status:404})),"error");assert.equal(T.snapshot().entries.length,0);});

test("publication scope is exact, case-sensitive, multi-label and sentinel-safe",()=>{
 const rows=[{bib_key:"a",publication_tags:"PUB-01;PUB-02"},{bib_key:"b",publication_tags:"PUB-010"},{bib_key:"c",publication_tags:""},{bib_key:"d",publication_tags:"OLD;unassigned"}];
 assert.equal(rows.filter(r=>T.matchesScope(r,"")).length,4);
 assert.equal(rows.filter(r=>T.matchesScope(r,"tag:PUB-01")).map(r=>r.bib_key).join(","),"a");
 assert.equal(rows.filter(r=>T.matchesScope(r,"tag:PUB-02")).length,1);
 assert.equal(rows.filter(r=>T.matchesScope(r,"tag:pub-01")).length,0);
 assert.equal(rows.filter(r=>T.matchesScope(r,"unassigned"))[0].bib_key,"c");
 assert.equal(rows.filter(r=>T.matchesScope(r,"tag:unassigned"))[0].bib_key,"d");
 const g=T.scopes(rows,[{id:"PUB-01",name:"First"},{id:"ZERO",name:"Unused"}]);
 assert.equal(g.find(x=>x.value==="tag:ZERO").count,0);
 assert.equal(g.find(x=>x.value==="tag:OLD").count,1);
 assert.equal(g.find(x=>x.value==="tag:OLD").label,"OLD (unconfigured)");
});
