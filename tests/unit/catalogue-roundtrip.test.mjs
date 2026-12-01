import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
const root=new URL("../../",import.meta.url);
const C=vm.runInNewContext(await readFile(new URL("src/core/catalogue-core.js",root),"utf8")+"\nCatalogue;",{URL});
const fixture=JSON.parse(await readFile(new URL("tests/fixtures/catalogue.synthetic.json",root),"utf8"));
const csv=await readFile(new URL("tests/fixtures/catalogue.synthetic.csv",root),"utf8");
const plain=x=>JSON.parse(JSON.stringify(x));
test("R3.2 canonical synthetic CSV parses, validates, and reopens without field loss",()=>{
  assert.deepEqual(plain(C.fields),fixture.fields);
  const rows=C.parseCSV(csv);
  assert.deepEqual(plain(rows),fixture.rows);
  for(const [i,r] of rows.entries()) assert.equal(C.check(r,rows.filter((_,j)=>i!==j)).errors.length,0,JSON.stringify(C.check(r).errors));
  assert.deepEqual(plain(C.parseCSV(C.csv(rows))),fixture.rows);
});
test("R3.2 empty canonical CSV is valid and contains no default rows",()=>{
  assert.deepEqual(plain(C.parseCSV(C.csv([]))),[]);
});
