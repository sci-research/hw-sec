"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync("src/core/catalogue-core.js","utf8"),ctx);
const A=vm.runInContext(fs.readFileSync("src/analytics/analytics-core.js","utf8")+"\nAnalyticsCore;",ctx);
const C=vm.runInContext("Catalogue",ctx);
const row=(key,values={})=>({...C.blank(),bib_key:key,...values});
const corpus=[
 row("a",{year:"2020",k:"K01",c:"C01",p:"P1;P2",category:"core",publication_type:"journal",abstract:"Text",evidence:"fulltext_reviewed"}),
 row("b",{year:"2022",k:"K07",p:"P2;P1",category:"supporting",publication_type:"conference",abstract:"  ",evidence:"abstract"}),
 row("c",{year:"",evidence:"evidence_verified"}),
 row("A",{year:"2020"})
];
test("overview deduplicates, distinguishes complete and partial labels, and counts primary P1",()=>{
 const o=A.overview(corpus);
 assert.equal(o.n,3);assert.equal(o.primary,1);assert.equal(o.core,1);
 assert.equal(o.complete,1);assert.equal(o.partial,1);assert.equal(o.unclassified,1);
 assert.equal(o.abstract,1);assert.equal(o.reviewed,2);
 assert.equal(o.coverage.classification,100/3);assert.equal(o.coverage.reviewed,200/3);
});
test("single-valued distributions include unknown and reconcile to corpus",()=>{
 const o=A.overview(corpus);
 for(const field of ["types","priority","evidence"])assert.equal(o[field].reduce((a,g)=>a+g.value,0),o.n);
 assert.equal(o.types.find(g=>g.name==="Unassigned").value,1);
 assert.equal(o.evidence.find(g=>g.name==="Unassigned").value,0);
});
test("empty corpus and filtered subset use correct denominator",()=>{
 const empty=A.overview([]);assert.equal(empty.n,0);assert.equal(empty.coverage.abstract,null);
 const one=A.overview([corpus[0]]);assert.equal(one.coverage.abstract,100);assert.equal(one.coverage.classification,100);
});
test("annual series zero-fills years and reports unknown separately",()=>{
 const t=A.annual(corpus);
 assert.equal(JSON.stringify(t.years),JSON.stringify(["2020","2021","2022"]));
 assert.equal(JSON.stringify(t.total),JSON.stringify([1,0,1]));
 assert.equal(JSON.stringify(t.core),JSON.stringify([1,0,0]));
 assert.equal(t.unknown,1);
});

test("trend modes, per-year denominator and selected-range cumulative",()=>{
 const t=A.trend(corpus,{field:"p",selected:["P1"],mode:"relative"});
 assert.equal(JSON.stringify(t.series[0].values),"[100,null,100]");
 assert.equal(JSON.stringify(t.totals),"[1,0,1]");
 const primary=A.trend(corpus,{field:"p",selected:["P1"],primary:true});
 assert.equal(JSON.stringify(primary.series[0].values),"[1,0,0]");
 const cumulative=A.trend(corpus,{field:"p",selected:["P1"],mode:"cumulative",start:"2021",end:"2022"});
 assert.equal(JSON.stringify(cumulative.series[0].values),"[0,1]");
 assert.equal(A.trendWorks(cumulative,"P1","2022").length,1);
 assert.equal(A.trendWorks(t,"P1","2021").length,0);
});
test("trend concept labels count each work once; unknown years excluded",()=>{
 const rows=[row("x",{year:"2020",concepts:"MTD; MTD; ISR"}),row("y",{year:"2022",concepts:"MTD"}),row("z",{concepts:"MTD"})];
 const t=A.trend(rows,{field:"concepts",selected:["MTD","ISR"],mode:"cumulative"});
 assert.equal(JSON.stringify(t.series[0].values),"[1,1,2]");
 assert.equal(A.trendWorks(t,"MTD","2022").length,2);
 assert.equal(t.unknown,1);
 assert.equal(A.trendOptions(rows,"concepts").find(x=>x.name==="MTD").count,3);
});
test("empty selection and single-valued trend dimensions",()=>{
 assert.equal(A.trend([]).years.length,0);
 assert.equal(A.trend(corpus,{selected:[]}).series.length,0);
 const t=A.trend(corpus,{field:"publication_type",selected:["journal","conference"]});
 assert.equal(JSON.stringify(t.series[0].values),"[1,0,0]");
 assert.equal(JSON.stringify(t.series[1].values),"[0,0,1]");
});

test("classification distributions count unique works and preserve primary P",()=>{
 const data=A.classification(corpus,false),primary=A.classification(corpus,true);
 assert.equal(data.n,3);
 assert.equal(data.dimensions.k.assigned,2);
 assert.equal(data.dimensions.p.assignments,4);
 assert.equal(data.dimensions.p.groups.find(g=>g.name==="P1").count,2);
 assert.equal(primary.dimensions.p.groups.find(g=>g.name==="P1").count,1);
 assert.equal(primary.dimensions.p.groups.reduce((s,g)=>s+g.count,0),3);
 assert.equal(data.dimensions.k.groups.find(g=>g.name==="K12").count,0);
 assert.equal(data.dimensions.k.groups.find(g=>g.name==="Unassigned").count,1);
});
test("classification percentages, exact drilldown, empty corpus and repeated labels",()=>{
 const rows=[row("x",{k:"K01;K01;K07",p:"P2;P1"}),row("y",{k:"K07",p:"P1"}),row("X",{k:"K12"})];
 const data=A.classification(rows);
 const g=data.dimensions.k.groups.find(g=>g.name==="K07");
 assert.equal(g.count,2);assert.equal(g.percent,100);
 assert.equal(g.matches.map(r=>r.bib_key).join(","),"x,y");
 assert.equal(data.dimensions.k.assignments,3);
 assert.equal(A.classification([]).dimensions.k.coverage,null);
 for(const field of ["category","evidence"])assert.equal(data.dimensions[field].groups.reduce((s,g)=>s+g.count,0),2);
});

test("matrix intersections reconcile with unique matching records and primary P",()=>{
 const m=A.correlation(corpus,"k","p",false,{includeUnknown:true}),p=A.correlation(corpus,"k","p",true,{includeUnknown:true});
 const cell=(m,a,b)=>m.cells[m.xs.indexOf(a)][m.ys.indexOf(b)];
 assert.equal(m.n,3);assert.equal(cell(m,"K07","P1").count,1);assert.equal(cell(p,"K07","P1").count,0);
 assert.equal(cell(m,"K07","P1").matches[0].bib_key,"b");assert.equal(cell(m,"K07","P1").rowPercent,100);
 assert.equal(cell(m,"K12","P1").rowPercent,null);assert.equal(cell(m,"Unassigned","Unassigned").count,1);
});
test("K by K symmetry, diagonal and year unknown handling",()=>{
 const rows=[row("x",{k:"K01;K07;K07",year:"2022"}),row("y",{k:"K01",year:""}),row("X",{k:"K12"})];
 const m=A.correlation(rows,"k","k");assert.equal(m.cells[0][6].count,1);assert.equal(m.cells[6][0].count,1);assert.equal(m.cells[0][0].count,2);
 const y=A.correlation(rows,"k","year",false,{includeUnknown:true});assert.equal(y.unknownY,1);assert.equal(y.cells[0][y.ys.indexOf("Unassigned")].count,1);
 assert.equal(A.correlation([],"k","p").cells[0][0].percent,null);
});

test("publication analytics reconciles groups, venue years and priority evidence",()=>{
 const rows=[row("x",{journal:"J",year:"2020",category:"core",evidence:"metadata",abstract:"Text",publication_type:"journal"}),row("y",{booktitle:"Conf",year:"2022",category:"supporting",evidence:"fulltext_reviewed"}),row("z",{abstract:" "}),row("X",{journal:"Other"})];
 const d=A.publicationAnalytics(rows);assert.equal(d.n,3);assert.equal(d.unknownYears,1);
 for(const field of ["venues","types","abstracts","evidence"])assert.equal(d[field].reduce((s,g)=>s+g.count,0),3);
 assert.equal(d.abstracts.find(g=>g.name==="Available").count,1);
 assert.equal(d.priorityEvidence.flatMap(g=>g.groups).reduce((s,g)=>s+g.count,0),3);
 assert.equal(d.priorityEvidence[0].groups[0].matches[0].bib_key,"x");
 assert.equal(d.timelines.find(g=>g.name==="J").points.map(p=>p.count).join(","),"1,0,0");
 assert.equal(A.publicationAnalytics([]).abstracts[0].percent,null);
});

test("concept network counts unique works, exact labels, symmetric overlap and thresholds",()=>{
 const rows=[row("x",{concepts:"MTD; ISR; MTD",year:"2020"}),row("y",{concepts:"MTD;ISR",year:"2022"}),row("z",{concepts:"MTD; CFI"}),row("w"),row("X",{concepts:"Ignored"})];
 const d=A.conceptAnalytics(rows,{limit:20,minPair:2});assert.equal(d.n,4);assert.equal(d.assigned,3);assert.equal(d.distinct,3);assert.equal(d.nodes[0].name,"MTD");assert.equal(d.nodes[0].count,3);assert.equal(d.cells[0][1].count,2);assert.equal(d.cells[1][0].count,2);assert.equal(d.cells[0][1].jaccard,2/3);assert.equal(d.edges.length,1);assert.equal(d.edges[0].matches.map(r=>r.bib_key).join(","),"x,y");assert.equal(d.timelines[0].points.map(p=>p.count).join(","),"1,0,1");assert.equal(d.unknownYears,2);assert.equal(A.conceptAnalytics(rows,{limit:1}).nodes.length,1);assert.equal(A.conceptAnalytics(rows,{minFrequency:4}).nodes.length,0);assert.equal(A.conceptAnalytics([]).edges.length,0);
});

test("analytics reports retain denominator and matching keys",()=>{
 const settings={primary:false,matrix:{x:"k",y:"p",includeUnknown:false}};
 const d=A.report(corpus,"correlation",settings);const cell=d.records.find(r=>r.group==="K07"&&r.secondary==="P1"&&r.measure==="row_percent");assert.equal(cell.value,100);assert.equal(cell.denominator,1);assert.equal(cell.bib_keys,'["b"]');assert.match(A.reportCSV(d),/settings_json/);
 const empty=A.report([],"overview");assert.equal(empty.n,0);assert.equal(empty.records.find(r=>r.group==="abstract"&&r.measure==="corpus_percent").value,null);
});
