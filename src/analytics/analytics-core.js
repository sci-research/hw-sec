"use strict";
const AnalyticsCore = Object.freeze({
 years(rows){
  const valid=Catalogue.uniqueRows(rows).map(r=>r.year).filter(y=>/^\d{4}$/.test(y)).map(Number);
  if(!valid.length)return [];
  return Array.from({length:Math.max(...valid)-Math.min(...valid)+1},(_,i)=>String(Math.min(...valid)+i));
 },
 overview(rows){
  const works=Catalogue.uniqueRows(rows),n=works.length;
  const count=fn=>works.filter(fn).length;
  const assigned=(r,k)=>Catalogue.labels(r[k]).some(v=>Catalogue.domains[k].includes(v));
  const complete=count(r=>["k","c","p"].every(k=>assigned(r,k)));
  const partial=count(r=>["k","c","p"].some(k=>assigned(r,k)))-complete;
  const pct=value=>n?100*value/n:null;
  const group=(field,order=[])=>{
   const m=new Map(Catalogue.stats(works,field));
   return [...new Set([...order,...m.keys()])].map(name=>({name,value:m.get(name)||0,percent:pct(m.get(name)||0)}));
  };
  const primary=count(r=>Catalogue.labels(r.p)[0]==="P1");
  const core=count(r=>r.category==="core");
  const abstract=count(r=>String(r.abstract||"").trim().length>0);
  const reviewed=count(r=>["fulltext_reviewed","evidence_verified"].includes(r.evidence));
  return {n,primary,core,complete,partial,unclassified:n-complete-partial,abstract,reviewed,
   coverage:{classification:pct(complete),abstract:pct(abstract),reviewed:pct(reviewed)},
   types:group("publication_type"),
   priority:group("category",["core","supporting","background","Unassigned"]),
   evidence:group("evidence",["metadata","abstract","fulltext_reviewed","evidence_verified","Unassigned"])};
 },
 trendLabels(r,field,primary=false){
  if(field==="all")return ["All publications"];
  if(Catalogue.domains[field]){
   const labels=Catalogue.labels(r[field]).filter(v=>Catalogue.domains[field].includes(v));
   return [...new Set((primary&&field==="p"?labels.slice(0,1):labels).length?(primary&&field==="p"?labels.slice(0,1):labels):["Unassigned"])];
  }
  if(field==="concepts")return [...new Set(String(r.concepts||"").split(";").map(v=>v.trim()).filter(Boolean))].concat(String(r.concepts||"").split(";").some(v=>v.trim())?[]:["Unassigned"]);
  if(["publication_type","category"].includes(field))return [r[field]||"Unassigned"];
  throw Error("Unsupported trend dimension");
 },
 trendOptions(rows,field,primary=false){
  const counts=new Map();
  for(const r of Catalogue.uniqueRows(rows))for(const label of this.trendLabels(r,field,primary))counts.set(label,(counts.get(label)||0)+1);
  if(Catalogue.domains[field])return [...Catalogue.domains[field],"Unassigned"].map(name=>({name,count:counts.get(name)||0}));
  return [...counts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
 },
 trend(rows,{field="k",selected=[],primary=false,mode="annual",start,end}={}){
  if(!["annual","cumulative","relative"].includes(mode))throw Error("Unsupported trend mode");
  const works=Catalogue.uniqueRows(rows),allYears=this.years(works);
  const years=allYears.filter(y=>(!start||Number(y)>=Number(start))&&(!end||Number(y)<=Number(end)));
  const buckets=new Map(years.map(y=>[y,[]]));
  for(const r of works)if(buckets.has(r.year))buckets.get(r.year).push(r);
  const totals=years.map(y=>buckets.get(y).length);
  const series=[...new Set(selected)].map(name=>{
   const matches=years.map(y=>buckets.get(y).filter(r=>this.trendLabels(r,field,primary).includes(name)));
   const counts=matches.map(a=>a.length);
   let running=0;
   const values=counts.map((n,i)=>mode==="cumulative"?(running+=n):mode==="relative"?(totals[i]?100*n/totals[i]:null):n);
   return {name,counts,values,matches};
  });
  return {years,totals,series,mode,unknown:works.filter(r=>!/^\d{4}$/.test(r.year)).length,inRange:totals.reduce((a,b)=>a+b,0),n:works.length};
 },
 trendWorks(result,name,year){
  const s=result.series.find(x=>x.name===name),i=result.years.indexOf(String(year));
  if(!s||i<0)return [];
  return result.mode==="cumulative"?s.matches.slice(0,i+1).flat():s.matches[i];
 },
 classification(rows,primary=false){
  const works=Catalogue.uniqueRows(rows),n=works.length;
  const result={n,primary,dimensions:{}};
  const percent=count=>n?100*count/n:null;
  for(const field of ["k","c","p","category","evidence"]){
   const domain=Catalogue.domains[field]||(field==="category"?["core","supporting","background"]:["metadata","abstract","fulltext_reviewed","evidence_verified"]);
   const buckets=new Map([...domain,"Unassigned"].map(k=>[k,[]]));
   let assignments=0,assigned=0;
   for(const row of works){
    const raw=Catalogue.domains[field]?Catalogue.labels(row[field]):[row[field]];
    const valid=[...new Set((field==="p"&&primary?raw.slice(0,1):raw).filter(v=>domain.includes(v)))];
    if(valid.length){assigned++;assignments+=valid.length;for(const v of valid)buckets.get(v).push(row);}
    else buckets.get("Unassigned").push(row);
   }
   result.dimensions[field]={assigned,assignments,coverage:percent(assigned),groups:[...buckets].map(([name,matches])=>({name,count:matches.length,percent:percent(matches.length),matches}))};
  }
  return result;
 },
 correlation(rows,x,y,primary=false,{includeUnknown=false}={}){
  if(!["k:p","k:c","k:k","c:p","k:year"].includes(x+":"+y))throw Error("Unsupported matrix");
  const works=Catalogue.uniqueRows(rows),n=works.length;
  const labels=(r,f)=>{
   if(f==="year")return /^\d{4}$/.test(r.year)?[r.year]:["Unassigned"];
   const raw=Catalogue.labels(r[f]);
   const valid=[...new Set((f==="p"&&primary?raw.slice(0,1):raw).filter(v=>Catalogue.domains[f].includes(v)))];
   return valid.length?valid:["Unassigned"];
  };
  const axis=f=>[...(f==="year"?[...new Set(works.filter(r=>/^\d{4}$/.test(r.year)).map(r=>r.year))].sort():Catalogue.domains[f]),...(includeUnknown?["Unassigned"]:[])];
  const xs=axis(x),ys=axis(y),xb=new Map(xs.map(v=>[v,[]])),yb=new Map(ys.map(v=>[v,[]]));
  for(const r of works){for(const v of labels(r,x))if(xb.has(v))xb.get(v).push(r);for(const v of labels(r,y))if(yb.has(v))yb.get(v).push(r);}
  const cells=xs.map(a=>ys.map(b=>{
   const right=new Set(yb.get(b)),matches=xb.get(a).filter(r=>right.has(r)),count=matches.length;
   return {count,percent:n?100*count/n:null,rowPercent:xb.get(a).length?100*count/xb.get(a).length:null,matches};
  }));
  return {x,y,xs,ys,cells,n,primary,rowTotals:xs.map(a=>xb.get(a).length),columnTotals:ys.map(b=>yb.get(b).length),unknownX:works.filter(r=>labels(r,x).includes("Unassigned")).length,unknownY:works.filter(r=>labels(r,y).includes("Unassigned")).length};
 },
 publicationAnalytics(rows){
  const works=Catalogue.uniqueRows(rows),n=works.length,years=this.years(works);
  const venue=r=>[r.journal,r.booktitle,r.publisher,r.institution].map(v=>String(v||"").trim()).find(Boolean)||"Unassigned";
  const group=(fn,domain=[])=>{
   const map=new Map(domain.map(v=>[v,[]]));
   for(const r of works){const v=fn(r);if(!map.has(v))map.set(v,[]);map.get(v).push(r);}
   return [...map].map(([name,matches])=>({name,matches,count:matches.length,percent:n?100*matches.length/n:null}));
  };
  const priority=["core","supporting","background","Unassigned"],evidence=["metadata","abstract","fulltext_reviewed","evidence_verified","Unassigned"];
  const label=(r,f,domain)=>domain.includes(r[f])?r[f]:"Unassigned";
  const venues=group(venue).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const types=group(r=>r.publication_type||"Unassigned").sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const abstracts=group(r=>String(r.abstract||"").trim()?"Available":"Missing",["Available","Missing"]);
  const evidenceGroups=group(r=>label(r,"evidence",evidence),evidence);
  const priorityEvidence=priority.map(name=>({name,groups:evidence.map(level=>{const matches=works.filter(r=>label(r,"category",priority)===name&&label(r,"evidence",evidence)===level);return {name:level,count:matches.length,matches};})}));
  const timelines=venues.map(g=>({name:g.name,points:years.map(year=>{const matches=g.matches.filter(r=>r.year===year);return {year,count:matches.length,matches};})}));
  return {n,years,venues,types,abstracts,evidence:evidenceGroups,priorityEvidence,timelines,unknownYears:works.filter(r=>!/^\d{4}$/.test(r.year)).length};
 },
 conceptAnalytics(rows,{limit=20,minFrequency=1,minPair=1}={}){
  const works=Catalogue.uniqueRows(rows),n=works.length,years=this.years(works),buckets=new Map();
  let assigned=0;
  for(const r of works){
   const labels=[...new Set(String(r.concepts||"").split(";").map(s=>s.trim()).filter(Boolean))];
   if(labels.length)assigned++;
   for(const name of labels){if(!buckets.has(name))buckets.set(name,[]);buckets.get(name).push(r);}
  }
  const all=[...buckets].map(([name,matches])=>({name,count:matches.length,matches,percent:n?100*matches.length/n:null})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const nodes=all.filter(g=>g.count>=minFrequency).slice(0,limit),sets=nodes.map(g=>new Set(g.matches));
  const cells=nodes.map((a,i)=>nodes.map((b,j)=>{
   const matches=a.matches.filter(r=>sets[j].has(r)),count=matches.length,union=a.count+b.count-count;
   return {count,matches,jaccard:union?count/union:null};
  }));
  const edges=[];
  nodes.forEach((a,i)=>nodes.forEach((b,j)=>{if(j>i&&cells[i][j].count>=minPair)edges.push({source:i,target:j,...cells[i][j]});}));
  const timelines=nodes.map(g=>({name:g.name,points:years.map(year=>{const matches=g.matches.filter(r=>r.year===year);return {year,count:matches.length,matches};})}));
  return {n,assigned,unassigned:n-assigned,distinct:all.length,all,nodes,cells,edges,years,timelines,unknownYears:works.filter(r=>!/^\d{4}$/.test(r.year)).length};
 },
 report(rows,view,settings={}){
  const works=Catalogue.uniqueRows(rows),n=works.length,records=[];
  const add=(chart,group,secondary,measure,value,denominator=null,matches=null)=>records.push({chart,group,secondary,measure,value,denominator,bib_keys:matches?JSON.stringify(matches.map(r=>r.bib_key)):null});
  const group=(chart,g)=>{add(chart,g.name,"","count",g.count,null,g.matches);add(chart,g.name,"","corpus_percent",g.percent,n,g.matches);};
  const annual=()=>{const t=this.annual(works);t.years.forEach((year,i)=>{add("Publication trends","All publications",year,"annual_count",t.total[i],null,works.filter(r=>r.year===year));add("Publication trends","Core literature",year,"annual_count",t.core[i],null,works.filter(r=>r.year===year&&r.category==="core"));});};
  if(view==="overview"){
   const o=this.overview(works);
   for(const key of ["n","primary","core","complete","partial","unclassified","abstract","reviewed"])add("Overview",key,"","count",o[key]);
   for(const [key,value] of Object.entries(o.coverage))add("Overview",key,"","corpus_percent",value,n);
   for(const [chart,groups] of [["Publication types",o.types],["Reading priority",o.priority],["Evidence coverage",o.evidence]])for(const g of groups){add(chart,g.name,"","count",g.value);add(chart,g.name,"","corpus_percent",g.percent,n);}
   annual();
  }else if(view==="trends"){
   const t=this.trend(works,settings.trend);
   for(const s of t.series)t.years.forEach((year,i)=>add("Research trends",s.name,year,t.mode,s.values[i],t.mode==="relative"?t.totals[i]:null,this.trendWorks(t,s.name,year)));
  }else if(view==="classification"){
   const d=this.classification(works,settings.primary);
   for(const [field,dim] of Object.entries(d.dimensions)){add("Coverage",field,"","corpus_percent",dim.coverage,n);add("Coverage",field,"","label_assignments",dim.assignments);for(const g of dim.groups)group(field,g);}
  }else if(view==="correlation"){
   const m=this.correlation(works,settings.matrix.x,settings.matrix.y,settings.primary,{includeUnknown:settings.matrix.includeUnknown});
   m.cells.forEach((row,i)=>row.forEach((c,j)=>{for(const [metric,value,denom] of [["count",c.count,null],["corpus_percent",c.percent,n],["row_percent",c.rowPercent,m.rowTotals[i]]])add("Co-occurrence",m.xs[i],m.ys[j],metric,value,denom,c.matches);}));
  }else if(view==="publications"){
   const d=this.publicationAnalytics(works),known=d.venues.filter(g=>g.name!=="Unassigned"),top=known.slice(0,settings.pubLimit),rest=known.slice(settings.pubLimit).flatMap(g=>g.matches),unknown=d.venues.find(g=>g.name==="Unassigned");
   for(const g of [...top,...(rest.length?[{name:"Other recorded venues",matches:rest,count:rest.length,percent:n?100*rest.length/n:null}]:[]),...(unknown?[unknown]:[])])group("Top publication venues",g);
   for(const [chart,groups] of [["Publication types",d.types],["Abstract availability",d.abstracts],["Evidence status",d.evidence]])for(const g of groups)group(chart,g);
   for(const t of d.timelines.filter(g=>top.slice(0,5).some(v=>v.name===g.name)))for(const q of t.points)add("Venue trends",t.name,q.year,"annual_count",q.count,null,q.matches);
   for(const g of d.priorityEvidence)for(const e of g.groups){add("Reading priority × evidence",g.name,e.name,"count",e.count,null,e.matches);add("Reading priority × evidence",g.name,e.name,"corpus_percent",n?100*e.count/n:null,n,e.matches);}
  }else if(view==="concepts"){
   const d=this.conceptAnalytics(works,settings.concepts);
   for(const g of d.nodes)group("Top scientific concepts",g);
   for(const e of d.edges)add("Concept network",d.nodes[e.source].name,d.nodes[e.target].name,"count",e.count,null,e.matches);
   d.cells.forEach((row,i)=>row.forEach((c,j)=>{add("Concept matrix",d.nodes[i].name,d.nodes[j].name,"count",c.count,null,c.matches);add("Concept matrix",d.nodes[i].name,d.nodes[j].name,"jaccard",c.jaccard,d.nodes[i].count+d.nodes[j].count-c.count,c.matches);}));
   for(const t of d.timelines.slice(0,5))for(const q of t.points)add("Concept trends",t.name,q.year,"annual_count",q.count,null,q.matches);
  }else throw Error("Unsupported report view");
  return {schema:"analytics-report-v1",view,n,settings,records};
 },
 reportCSV(report){
  const fields=["chart","group","secondary","measure","value","denominator","bib_keys"];
  // Guard spreadsheet formula execution; retain exact keys/settings in JSON.
  const escape=v=>{let s=v===null||v===undefined?"":String(v);if(typeof v==="string"&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  const meta=["view","filtered_count","settings_json"];
  return [...[meta.concat(fields).map(escape).join(",")],...report.records.map(r=>[report.view,report.n,JSON.stringify(report.settings),...fields.map(f=>r[f])].map(escape).join(","))].join("\r\n")+"\r\n";
 },
 annual(rows){
  const unique=Catalogue.uniqueRows(rows),years=this.years(unique);
  return {years,total:years.map(y=>unique.filter(r=>r.year===y).length),core:years.map(y=>unique.filter(r=>r.year===y&&r.category==="core").length),unknown:unique.filter(r=>!/^\d{4}$/.test(r.year)).length};
 }
});
