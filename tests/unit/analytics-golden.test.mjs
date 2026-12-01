import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
const root=new URL("../../",import.meta.url);
const ctx=vm.createContext({URL});
for(const path of ["src/core/catalogue-core.js","src/analytics/analytics-core.js"])
  vm.runInContext(await readFile(new URL(path,root),"utf8"),ctx,{filename:path});
const C=vm.runInContext("Catalogue",ctx), A=vm.runInContext("AnalyticsCore",ctx);
const fixture=JSON.parse(await readFile(new URL("tests/fixtures/catalogue.synthetic.json",root),"utf8"));
const rows=C.parseCSV(await readFile(new URL("tests/fixtures/catalogue.synthetic.csv",root),"utf8"));
const E=fixture.expected, plain=x=>JSON.parse(JSON.stringify(x)), keys=xs=>Array.from(xs,r=>r.bib_key);
const near=(actual,expected)=>{if(expected===null)assert.equal(actual,null);else {assert.equal(typeof actual,"number");assert.ok(Math.abs(actual-expected)<=1e-9,actual+" != "+expected);}};
const cell=(m,x,y)=>m.cells[m.xs.indexOf(x)][m.ys.indexOf(y)];
const group=(d,field,label)=>d.dimensions[field].groups.find(g=>g.name===label);
test("G01–G03 actual CSV: overview, unique works, coverage and annual counts",()=>{
  assert.deepEqual(plain(rows),fixture.rows);
  const o=A.overview(rows);
  for(const k of ["n","primary","core","complete","partial","unclassified","abstract","reviewed"])assert.equal(o[k],E[k]);
  near(o.coverage.classification,100/3);near(o.coverage.abstract,100/3);near(o.coverage.reviewed,200/3);
  for(const k of ["types","priority","evidence"])assert.equal(o[k].reduce((s,g)=>s+g.value,0),3);
  const t=A.annual(rows);
  assert.deepEqual(plain(t.years),E.years);assert.deepEqual(plain(t.total),E.annual);assert.deepEqual(plain(t.core),E.coreAnnual);assert.equal(t.unknown,E.unknownYears);
  assert.equal(A.overview([...rows,{...rows[0],bib_key:"SYNTHETIC_A"}]).n,3);
});
test("G04–G05 all seven trend dimensions, primary/any, relative null and range drilldown",()=>{
  for(const [field,label,counts] of [["all","All publications",[1,0,1]],["k","K01",[1,0,0]],["c","C01",[1,0,0]],["p","P1",E.p1Any],["concepts","MTD",[1,0,1]],["publication_type","conference",[0,0,1]],["category","core",[1,0,0]]]){
    const t=A.trend(rows,{field,selected:[label],mode:"annual"});
    assert.deepEqual(plain(t.series[0].values),counts,field);
    assert.equal(t.unknown,1);
  }
  const p={field:"p",selected:["P1"]};
  assert.deepEqual(plain(A.trend(rows,{...p,primary:true}).series[0].values),E.p1Primary);
  assert.deepEqual(plain(A.trend(rows,{...p,mode:"relative"}).series[0].values),E.p1Relative);
  const cum=A.trend(rows,{...p,mode:"cumulative",start:"2021",end:"2022"});
  assert.deepEqual(plain(cum.series[0].values),E.p1Cumulative2021to2022);
  assert.deepEqual(keys(A.trendWorks(cum,"P1","2022")),["synthetic_b"]);
});
test("G06 classification preserves multi-label assignments and exact membership",()=>{
  const d=A.classification(rows),p=A.classification(rows,true);
  assert.equal(d.dimensions.k.assigned,2);assert.equal(d.dimensions.p.assignments,4);
  assert.equal(group(d,"p","P1").count,2);
  near(group(d,"p","P1").percent,200/3);
  assert.deepEqual(keys(group(d,"p","P1").matches),["synthetic_a","synthetic_b"]);
  assert.deepEqual(keys(group(p,"p","P1").matches),["synthetic_a"]);
  assert.deepEqual(keys(group(d,"k","Unassigned").matches),["synthetic_c"]);
});
test("G07–G09 all five matrices, exact intersection keys, denominator and unknown axes",()=>{
  const cases=[["k","p","K07","P1",["synthetic_b"]],["k","c","K01","C01",["synthetic_a"]],["k","k","K01","K01",["synthetic_a"]],["c","p","C01","P2",["synthetic_a"]],["k","year","K07","2022",["synthetic_b"]]];
  for(const [x,y,a,b,expected] of cases){
    const m=A.correlation(rows,x,y,false,{includeUnknown:true}),c=cell(m,a,b);
    assert.equal(c.count,expected.length);assert.deepEqual(keys(c.matches),expected);
    near(c.percent,100/3);near(c.rowPercent,100);
    assert.equal(m.xs.includes("Unassigned"),true);assert.equal(m.ys.includes("Unassigned"),true);
    assert.equal(A.correlation(rows,x,y).xs.includes("Unassigned"),false);
  }
  const m=A.correlation(rows,"k","p",false,{includeUnknown:true}),p=A.correlation(rows,"k","p",true,{includeUnknown:true});
  assert.equal(cell(m,"K07","P1").count,E.k07p1.count);assert.deepEqual(keys(cell(m,"K07","P1").matches),E.k07p1.keys);
  assert.equal(cell(p,"K07","P1").count,0);assert.equal(cell(m,"K12","P1").rowPercent,null);assert.equal(cell(m,"Unassigned","Unassigned").count,1);
});
test("G10 concept frequencies, Jaccard and graph threshold independent of matrix",()=>{
  const d=A.conceptAnalytics(rows,{minPair:2}),i=d.nodes.findIndex(x=>x.name==="MTD"),j=d.nodes.findIndex(x=>x.name==="ISR");
  for(const name of ["MTD","ISR","CFI"])assert.equal(d.all.find(x=>x.name===name).count,E.concept[name]);
  assert.equal(d.cells[i][j].count,E.concept.intersection);near(d.cells[i][j].jaccard,E.concept.jaccard);
  assert.deepEqual(keys(d.cells[i][j].matches),["synthetic_a","synthetic_b"]);
  assert.equal(d.nodes.length,3);assert.equal(d.edges.length,1);
  assert.deepEqual(plain(d.cells),plain(A.conceptAnalytics(rows,{minPair:3}).cells));
  assert.equal(A.conceptAnalytics(rows,{minPair:3}).edges.length,0);
});
test("G11 publication analytics: venue precedence, timeline, evidence reconciliation",()=>{
  const d=A.publicationAnalytics(rows);
  assert.equal(d.n,3);assert.equal(d.unknownYears,1);
  for(const [name,key] of [["Synthetic Journal","synthetic_a"],["Synthetic Conference","synthetic_b"],["Unassigned","synthetic_c"]])
    assert.deepEqual(keys(d.venues.find(g=>g.name===name).matches),[key]);
  for(const field of ["venues","types","abstracts","evidence"])assert.equal(d[field].reduce((s,g)=>s+g.count,0),3);
  assert.deepEqual(Array.from(d.timelines.find(t=>t.name==="Synthetic Journal").points,p=>p.count),[1,0,0]);
  assert.equal(d.priorityEvidence.flatMap(g=>g.groups).reduce((s,g)=>s+g.count,0),3);
});
test("G12 six report views, exact row provenance and null denominators",()=>{
  const settings={primary:false,trend:{field:"p",selected:["P1"],mode:"relative"},matrix:{x:"k",y:"p",includeUnknown:true},pubLimit:1,concepts:{minPair:2}};
  for(const view of ["overview","trends","classification","correlation","publications","concepts"]){
    const d=A.report(rows,view,settings);
    assert.equal(d.schema,"analytics-report-v1");assert.equal(d.n,3);assert.equal(d.view,view);assert.ok(d.records.length);
    assert.deepEqual(plain(d.settings),settings);
    for(const r of d.records)if(r.bib_keys!==null)for(const k of JSON.parse(r.bib_keys))assert.ok(fixture.rows.some(x=>x.bib_key===k));
    assert.match(A.reportCSV(d),/settings_json/);
    assert.equal(A.report([],view,settings).n,0);
  }
  const r=A.report(rows,"correlation",settings).records.find(r=>r.group==="K07"&&r.secondary==="P1"&&r.measure==="row_percent");
  assert.equal(r.value,100);assert.equal(r.denominator,1);assert.equal(r.bib_keys,'["synthetic_b"]');
  const gap=A.report(rows,"trends",settings).records.find(r=>r.secondary==="2021");
  assert.equal(gap.value,null);assert.equal(gap.denominator,0);assert.equal(gap.bib_keys,"[]");
  const csv=A.reportCSV({view:"test",n:1,settings:{},records:[{chart:"=formula",group:"+plus",secondary:"@tag",measure:"-minus",value:null,denominator:0,bib_keys:'["synthetic_a"]'}]});
  for(const value of ["'=formula","'+plus","'@tag","'-minus"])assert.ok(csv.includes(value));
});
test("empty and filtered corpus invariants; golden fixture not mutated",()=>{
  assert.equal(A.overview([]).coverage.classification,null);
  assert.equal(A.classification([]).dimensions.k.coverage,null);
  assert.equal(A.correlation([],"k","p").cells[0][0].percent,null);
  const o=A.overview([rows[0]]);assert.equal(o.n,1);assert.equal(o.coverage.classification,100);
  assert.deepEqual(plain(rows),fixture.rows);
});
