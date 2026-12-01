import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
const root=new URL("../../",import.meta.url);
const ctx=vm.createContext({URL});
for(const p of ["src/core/catalogue-core.js","src/core/catalogue-state.js"])
  vm.runInContext(await readFile(new URL(p,root),"utf8"),ctx,{filename:p});
const C=vm.runInContext("Catalogue",ctx), S=vm.runInContext("CatalogueState",ctx);
const csv=await readFile(new URL("tests/fixtures/catalogue.synthetic.csv",root),"utf8");
const fixture=JSON.parse(await readFile(new URL("tests/fixtures/catalogue.synthetic.json",root),"utf8"));
const plain=v=>JSON.parse(JSON.stringify(v));
const open=(s,rows=C.parseCSV(csv))=>s.replace(rows,{kind:"csv",name:"synthetic.csv"},s.snapshot().revision);
const create=()=>S.create(C);
test("R4.1 cold start has no catalogue, rows, checkpoint or export",()=>{
  const s=create();
  assert.deepEqual(plain(s.snapshot()),{rows:[],revision:0,session:0,source:{kind:"none",name:"No CSV loaded"},loaded:false,count:0,checkpoint:null,lastExportRequestedRevision:null,dirty:false});
  assert.throws(()=>s.commit(C.parseCSV(csv),0),/Open a CSV/);
  assert.throws(()=>s.markExportRequested(0),/Open a CSV/);
});
test("R4.1 open establishes clean input checkpoint and canonical order",()=>{
  const s=create(),v=open(s);
  assert.equal(v.revision,1);assert.equal(v.session,1);assert.equal(v.loaded,true);
  assert.equal(v.count,3);assert.equal(v.dirty,false);
  assert.deepEqual(plain(v.rows),fixture.rows);
  assert.deepEqual(plain(v.checkpoint),{kind:"opened",revision:1});
  assert.equal(v.lastExportRequestedRevision,null);
});
test("R4.1 explicitly created empty catalogue is distinct from cold start",()=>{
  const s=create(),v=s.replace([],{kind:"new",name:"New in-memory catalogue"},0);
  assert.equal(v.loaded,true);assert.equal(v.count,0);assert.equal(v.dirty,false);
  assert.equal(v.checkpoint.kind,"new");
  assert.throws(()=>s.replace(C.parseCSV(csv),{kind:"new",name:"New"},1),/must be empty/);
  assert.equal(s.snapshot().revision,1);
});
test("R4.1 accepted snapshots are deeply frozen and isolated from caller inputs",()=>{
  const s=create(),input=C.parseCSV(csv),v=open(s,input);
  input[0].title="Unapplied draft";input.push(C.blank());
  assert.equal(v.rows[0].title,fixture.rows[0].title);assert.equal(s.snapshot().count,3);
  for(const x of [v,v.rows,v.rows[0],v.source,v.checkpoint])assert.ok(Object.isFrozen(x));
  assert.throws(()=>{v.rows[0].title="Mutated";},TypeError);
  // Array.prototype.pop throws in the VM realm; check error name and unchanged state.
  assert.throws(()=>{v.rows.pop();}, {name:"TypeError"});
  assert.deepEqual(plain(s.snapshot().rows),fixture.rows);
});
test("R4.1 accepted edit changes revision once and preserves unchanged record identity",()=>{
  const s=create(),v=open(s);
  const edited={...v.rows[0],notes:"Accepted notes"};
  const next=s.commit([edited,...v.rows.slice(1)],v.revision);
  assert.equal(next.revision,v.revision+1);assert.equal(next.session,v.session);
  assert.equal(next.dirty,true);assert.equal(next.rows[1],v.rows[1]);
  assert.equal(next.rows[0].notes,"Accepted notes");
  assert.equal(v.rows[0].notes,fixture.rows[0].notes);
  edited.notes="Later draft";assert.equal(s.snapshot().rows[0].notes,"Accepted notes");
});
test("R4.1 identical commit is a no-op, including cloned records",()=>{
  const s=create(),v=open(s);
  const next=s.commit(v.rows.map(r=>({...r})),v.revision);
  assert.equal(next.revision,v.revision);assert.equal(next.rows,v.rows);assert.equal(next.dirty,false);
});
test("R4.1 stale replacement and commit reject without mutating accepted state",()=>{
  const s=create(),v=open(s);
  const next=s.commit(v.rows.slice(0,2),v.revision);
  assert.throws(()=>s.commit(v.rows,v.revision),/Catalogue changed/);
  assert.throws(()=>s.replace([],{kind:"new",name:"New"},v.revision),/Catalogue changed/);
  assert.deepEqual(plain(s.snapshot()),plain(next));
});
test("R4.1 malformed structural records and invalid descriptors are atomic failures",()=>{
  const s=create(),v=open(s);
  for(const input of [[{...v.rows[0],year:2020}],[{...v.rows[0],extra:"bad"}],Array(1),[null],null])
    assert.throws(()=>s.commit(input,v.revision),/Canonical|canonical|array/);
  assert.throws(()=>s.replace([],{kind:"network",name:"Bad"},v.revision),/Invalid catalogue source/);
  assert.deepEqual(plain(s.snapshot()),plain(v));
});
test("R4.1 semantically invalid input is retained for explicit validation, not silently repaired",()=>{
  const s=create(),input=C.parseCSV(csv);
  input[0].title="";
  const v=open(s,input);
  assert.ok(C.check(v.rows[0],v.rows.slice(1)).errors.length);
  assert.equal(v.rows[0].title,"");assert.equal(v.count,3);assert.equal(v.dirty,false);
});
test("R4.1 full export request advances checkpoint without mutation or disk-save claim",()=>{
  const s=create(),v=open(s);
  const edited=s.commit([{...v.rows[0],category:"supporting"},...v.rows.slice(1)],v.revision);
  const exported=s.markExportRequested(edited.revision);
  assert.equal(exported.revision,edited.revision);assert.equal(exported.rows,edited.rows);
  assert.equal(exported.dirty,false);assert.equal(exported.checkpoint.kind,"export-request");
  assert.equal(exported.lastExportRequestedRevision,edited.revision);
  assert.equal(C.parseCSV(C.csv(exported.rows))[0].category,"supporting");
  const later=s.commit(exported.rows.slice(1),exported.revision);
  assert.equal(later.dirty,true);
  assert.equal(later.lastExportRequestedRevision,edited.revision);
});
test("R4.1 stale download request cannot clear newer accepted changes",()=>{
  const s=create(),v=open(s);
  const edit=s.commit(v.rows.slice(1),v.revision);
  assert.throws(()=>s.markExportRequested(v.revision),/Catalogue changed/);
  assert.equal(s.snapshot().dirty,true);assert.equal(s.snapshot().revision,edit.revision);
});
test("R4.1 replacement invalidates old revisions and resets export history",()=>{
  const s=create(),v=open(s);
  s.markExportRequested(v.revision);
  const next=open(s);
  assert.equal(next.session,v.session+1);assert.equal(next.revision,v.revision+1);
  assert.equal(next.lastExportRequestedRevision,null);assert.equal(next.dirty,false);
  assert.throws(()=>s.markExportRequested(v.revision),/Catalogue changed/);
});
test("R4.1 separate instances and reload-equivalent construction do not share state",()=>{
  const a=create(),b=create(),v=open(a);
  a.commit(v.rows.slice(0,1),v.revision);
  assert.equal(b.snapshot().loaded,false);assert.equal(b.snapshot().count,0);
  assert.equal(create().snapshot().revision,0);
  assert.equal(a.snapshot().count,1);
});
