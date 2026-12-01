import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
const root=new URL("../../",import.meta.url);
const ctx=vm.createContext({URL});
for(const p of ["src/core/catalogue-core.js","src/core/publication-tags.js"])vm.runInContext(await readFile(new URL(p,root),"utf8"),ctx);
const C=vm.runInContext("Catalogue",ctx),T=vm.runInContext("PublicationTags",ctx);
test("generic tag configuration loads the correct relative path and preserves unknown IDs",async()=>{
 const config=await readFile(new URL("src/config/publication-tags.yaml",root),"utf8");
 assert.equal(await T.load(async(path,options)=>{assert.equal(path,"config/publication-tags.yaml");assert.equal(options.cache,"no-store");return {ok:true,text:async()=>config};}),"ready");
 assert.equal(T.snapshot().entries.length,0);
 assert.equal(T.choices("OLD-VALID").unknown.join(";"),"OLD-VALID");
 assert.equal(T.scopes([{bib_key:"synthetic",publication_tags:"OLD-VALID"}]).find(x=>x.value==="tag:OLD-VALID").count,1);
});
test("generic Markdown template preserves eight section IDs",async()=>{
 const text=await readFile(new URL("src/templates/research-notes-template.md",root),"utf8");
 const sections=C.noteSections(text);
 assert.ok(sections);
 assert.equal(sections.map(x=>x.id).join(","),"summary,ex_summary,research_problem,threat_model,proposed_mechanism,evaluation_results,limitations,research_relevance");
});
