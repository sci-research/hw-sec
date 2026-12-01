import test from "node:test";
import assert from "node:assert/strict";
import {readFile,mkdtemp,writeFile,rm,mkdir,cp,symlink} from "node:fs/promises";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {execFileSync,spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {loadClassicCore,plain} from "../helpers/classic-core.mjs";
const root=new URL("../../",import.meta.url);
const json=async p=>JSON.parse(await readFile(new URL(p,root),"utf8"));
const fixture=await json("tests/fixtures/catalogue.synthetic.json");
const sha=b=>createHash("sha256").update(b).digest("hex");

test("R2.4 toolchain: genuine lockfile and exact direct pins",async()=>{
  const p=await json("package.json"),l=await json("package-lock.json");
  assert.equal(l.lockfileVersion,3);
  for(const group of ["dependencies","devDependencies"]){
    assert.deepEqual(l.packages[""][group],p[group]);
    for(const [name,version] of Object.entries(p[group])){
      assert.match(version,/^\d+\.\d+\.\d+$/);
      assert.equal(l.packages["node_modules/"+name].version,version);
      assert.match(l.packages["node_modules/"+name].integrity,/^sha512-/);
    }
  }
  assert.equal("v"+p.engines.node,process.version);
});
test("R2.4 synthetic fixture: canonical order, strings, unique keys, CSV escaping",async()=>{
  const canonical="bib_key entry_type publication_type author title year journal booktitle doi url volume number pages publisher institution organization editor edition series month type howpublished eprint archiveprefix note extra_bib_fields k c p concepts category notes evidence basis abstract publication_tags fulltext_url".split(" ");
  assert.deepEqual(fixture.fields,canonical);
  assert.equal(fixture.fields.length,37);
  assert.equal(new Set(fixture.rows.map(r=>r.bib_key.toLowerCase())).size,fixture.rows.length);
  for(const r of fixture.rows){
    assert.deepEqual(Object.keys(r),canonical);
    assert.ok(Object.values(r).every(v=>typeof v==="string"));
    assert.match(r.bib_key,/^synthetic_/);
    assert.match(r.url,/^https:\/\/example\.invalid\//);
  }
  const expected=canonical.join(",")+"\n"+fixture.rows.map(r=>canonical.map(k=>'"'+r[k].replaceAll('"','""')+'"').join(",")).join("\n")+"\n";
  assert.equal(await readFile(new URL("tests/fixtures/catalogue.synthetic.csv",root),"utf8"),expected);
});
test("R2.4 golden fixture contract: expected values are present, not application test results",()=>{
  const e=fixture.expected;
  assert.equal(e.n,3);
  assert.equal(e.complete+e.partial+e.unclassified,e.n);
  assert.deepEqual(e.years,["2020","2021","2022"]);
  assert.deepEqual(e.p1Relative,[100,null,100]);
  assert.equal(e.concept.jaccard,2/3);
  assert.deepEqual(e.k07p1.keys,["synthetic_b"]);
});
test("R2.4 classic-script harness: dependency order and JSON realm normalization",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"hw-sec-harness-"));
  try{
    const a=join(dir,"a.js"),b=join(dir,"b.js");
    await writeFile(a,"const First={value:2};");
    await writeFile(b,"const Second={count:First.value+1,missing:null};");
    assert.deepEqual(plain(await loadClassicCore([a,b],"Second")),{count:3,missing:null});
    await assert.rejects(loadClassicCore([b,a],"Second"),/First is not defined/);
  }finally{await rm(dir,{recursive:true,force:true});}
});
test("R2.4 built artifact: committed manifest verifies",()=>{
  execFileSync(process.execPath,[new URL("scripts/verify-build.mjs",root).pathname],{stdio:"pipe"});
});
test("R2.4 verifier rejects injected data, tampering, missing asset, and symlink",async()=>{
  const tmp=await mkdtemp(join(tmpdir(),"hw-sec-verify-"));
  try{
    const dist=join(tmp,"dist"),scripts=join(tmp,"scripts");
    await mkdir(dist);await mkdir(scripts);
    await cp(new URL("scripts/verify-build.mjs",root),join(scripts,"verify-build.mjs"));
    const verify=()=>spawnSync(process.execPath,[join(scripts,"verify-build.mjs")],{encoding:"utf8"});
    const text="synthetic scaffold";
    await writeFile(join(dist,"index.html"),text);await writeFile(join(dist,".nojekyll"),"");
    await writeFile(join(dist,"build-manifest.json"),JSON.stringify({files:[{path:"index.html",bytes:Buffer.byteLength(text),sha256:sha(text)},{path:".nojekyll",bytes:0,sha256:sha("")}]}));
    assert.equal(verify().status,0);
    await writeFile(join(dist,"injected.csv"),"synthetic");
    let r=verify();assert.notEqual(r.status,0);assert.match(r.stderr,/Forbidden output/);
    await rm(join(dist,"injected.csv"));
    await writeFile(join(dist,"index.html"),"tampered");
    r=verify();assert.notEqual(r.status,0);assert.match(r.stderr,/Hash mismatch/);
    await rm(join(dist,"index.html"));
    r=verify();assert.notEqual(r.status,0);assert.match(r.stderr,/Incomplete artifact/);
    await writeFile(join(dist,"index.html"),text);
    await symlink("index.html",join(dist,"link.html"));
    r=verify();assert.notEqual(r.status,0);assert.match(r.stderr,/Symlink/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});
