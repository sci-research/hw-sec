"use strict";
const AnalyticsUI = (() => {
 const $=id=>document.getElementById(id);
 const tabs=["overview","trends","classification","correlation","concepts","publications"];
 let active="overview",charts=[],lastRows=[],lastPrimary=false,legacyRender=null,observer=null,openPaper=null,trendField="",trendSelected=[],trendResult=null,trendChoice=null,trendVisible=null,trendRange=null,trendZoom=null,classResult=null,classChoice={field:"k",name:"K01"},matrixResult=null,matrixChoice=null,pubItems=new Map(),pubChoice="",conceptItems=new Map(),conceptChoice="";
 const icon=(name)=>{const i=document.createElement("img");i.src="vendor/icons/"+name+".svg";i.alt="";i.width=20;i.height=20;i.onerror=()=>i.remove();return i;};
 function dispose(){charts.forEach(chart=>chart.dispose());charts=[];document.querySelectorAll(".chart-export-actions").forEach(n=>n.remove());}
 function init(onOpenPaper){
  openPaper=onOpenPaper;
  $("reportCSV").onclick=()=>exportReport("csv");$("reportJSON").onclick=()=>exportReport("json");$("reportCopy").onclick=()=>exportReport("copy");
  for(const id of ["conceptLimit","conceptMin","conceptPair","conceptMeasure"])$(id).onchange=()=>render(lastRows,lastPrimary,legacyRender);
  $("conceptInspect").onchange=()=>selectConcept($("conceptInspect").value);
  for(const id of ["pubLimit","pubMeasure"])$(id).onchange=()=>render(lastRows,lastPrimary,legacyRender);
  $("pubInspect").onchange=()=>selectPublicationGroup($("pubInspect").value);
  for(const id of ["matrix","matrixMeasure","matrixUnknown","matrixLabels"])$(id).onchange=()=>{if(id==="matrix")matrixChoice=null;render(lastRows,lastPrimary,legacyRender);};
  for(const id of ["matrixRow","matrixColumn"])$(id).onchange=()=>selectMatrix($("matrixRow").value,$("matrixColumn").value);
  for(const id of ["classificationMeasure","classificationOrder"])$(id).onchange=()=>render(lastRows,lastPrimary,legacyRender);
  $("classificationDimension").onchange=()=>{classChoice={field:$("classificationDimension").value,name:""};renderClassResults();};
  $("classificationLabel").onchange=()=>{classChoice.name=$("classificationLabel").value;renderClassResults();};
  for(const id of ["trendDimension","trendMode","trendStart","trendEnd"])$(id).onchange=()=>{if(id==="trendDimension"){trendField="";trendChoice=null;trendVisible=null;}if(id==="trendStart"||id==="trendEnd")trendRange=[$("trendStart").value,$("trendEnd").value];trendZoom=null;render(lastRows,lastPrimary,legacyRender);};
  $("trendReset").onclick=()=>{trendField="";trendChoice=null;trendVisible=null;render(lastRows,lastPrimary,legacyRender);};
  $("trendClear").onclick=()=>{trendSelected=[];trendChoice=null;trendVisible=null;render(lastRows,lastPrimary,legacyRender);};
  for(const id of ["trendInspectSeries","trendInspectYear"])$(id).onchange=()=>{trendChoice={name:$("trendInspectSeries").value,year:$("trendInspectYear").value};renderDrilldown();};
  if(window.echarts)echarts.registerTheme(AnalyticsTheme.name,AnalyticsTheme.options);
  const icons=["layout-dashboard","chart-line","chart-bar","grid-dots","affiliate","books"];
  document.querySelectorAll("[data-analytics-tab]").forEach((b,i)=>{b.prepend(icon(icons[i]));b.onclick=()=>{active=tabs[i];render(lastRows,lastPrimary,legacyRender);};});
  if(window.ResizeObserver){observer=new ResizeObserver(()=>{charts.forEach(chart=>chart.resize());});observer.observe($("analyticsPanel"));}
 }

 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const pretty=v=>({core:"Core",supporting:"Supporting",background:"Background",metadata:"Metadata",abstract:"Abstract reviewed",fulltext_reviewed:"Full-text reviewed",evidence_verified:"Evidence verified",Unassigned:"Unassigned"})[v]||v.replaceAll("_"," ").replace(/^./,x=>x.toUpperCase());
 const pct=v=>v===null?"—":v.toFixed(1)+"%";
 const tone={core:"#206bc4",supporting:"#0d9488",background:"#7950f2",Unassigned:"#94a3b8",metadata:"#94a3b8",abstract:"#b7791f",fulltext_reviewed:"#206bc4",evidence_verified:"#0d9488",journal:"#206bc4",conference:"#0d9488",preprint:"#7950f2",survey:"#b7791f",standard:"#64748b"};

 function currentSettings(){
  const filters=Object.fromEntries(["query","fk","fc","fp","pm","fy","fcat","fe","ft","fpub"].map(id=>[id,$(id).value]));
  const [x,y]=$("matrix").value.toLowerCase().split(" × ");
  return {filters,publicationScope:{value:$("fpub").value,label:$("fpub").selectedOptions[0]?.textContent||"All publications"},primary:lastPrimary,trend:{field:$("trendDimension").value,selected:trendSelected.slice(),primary:lastPrimary,mode:$("trendMode").value,start:$("trendStart").value,end:$("trendEnd").value},matrix:{x,y,includeUnknown:$("matrixUnknown").checked,measure:$("matrixMeasure").value},classification:{measure:$("classificationMeasure").value,order:$("classificationOrder").value},pubLimit:Number($("pubLimit").value),pubMeasure:$("pubMeasure").value,concepts:{limit:Number($("conceptLimit").value),minFrequency:Math.max(1,Math.floor(Number($("conceptMin").value)||1)),minPair:Math.max(1,Math.floor(Number($("conceptPair").value)||1)),measure:$("conceptMeasure").value}};
 }
 function reportName(label){return "research-"+active+"-"+String(label).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
 function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function exportReport(format){
  try{
   const report=AnalyticsCore.report(lastRows,active,currentSettings());
   report.generated_at=new Date().toISOString();
   const csv=AnalyticsCore.reportCSV(report);
   if(format==="copy"){await navigator.clipboard.writeText(csv);$("reportStatus").textContent="Statistics copied as CSV.";return;}
   downloadBlob(new Blob([format==="csv"?"\uFEFF"+csv:JSON.stringify(report,null,2)],{type:format==="csv"?"text/csv;charset=utf-8":"application/json"}),reportName("statistics")+"."+format);
   $("reportStatus").textContent="Prepared "+format.toUpperCase()+" report ("+report.records.length+" statistical rows).";
  }catch(e){$("reportStatus").textContent="Export failed: "+e.message;}
 }
 function chartTitle(host){return host.closest(".card")?.querySelector("h3")?.textContent||"Research chart";}
 function exportSvg(chart,host){
  const original=host.querySelector("svg");if(!original)throw Error("Chart SVG unavailable");
  const svg=original.cloneNode(true),ns="http://www.w3.org/2000/svg";
  const w=chart.getWidth(),h=chart.getHeight(),title=chartTitle(host);
  if(w<=0||h<=0)throw Error("Chart is not visible");
  const report=AnalyticsCore.report(lastRows,active,currentSettings());
  const caption=host.closest(".card")?.querySelector(".analytics-note")?.textContent||"";
  const lines=[title,"Filtered corpus: N = "+report.n+" · "+(lastPrimary?"Primary P":"Any P role"),caption].filter(Boolean);
  const width=Math.max(w,700),wrapped=lines.flatMap(line=>{const parts=[];let s="";for(const word of line.split(" ")){if(s.length+word.length>Math.floor(width/7)&&s){parts.push(s);s=word;}else s+=(s?" ":"")+word;}if(s)parts.push(s);return parts;});
  const footer=wrapped.length*18+20;
  const root=document.createElementNS(ns,"svg");root.setAttribute("xmlns",ns);root.setAttribute("width",width);root.setAttribute("height",h+footer);root.setAttribute("viewBox","0 0 "+width+" "+(h+footer));
  const background=document.createElementNS(ns,"rect");background.setAttribute("width","100%");background.setAttribute("height","100%");background.setAttribute("fill","#fff");root.append(background);
  const meta=document.createElementNS(ns,"metadata");meta.textContent=JSON.stringify({view:active,n:report.n,settings:report.settings,chart:title,generated_at:new Date().toISOString(),chart_option:chart.getOption()});root.append(meta);
  svg.setAttribute("x",String((width-w)/2));svg.setAttribute("y","0");svg.setAttribute("width",w);svg.setAttribute("height",h);root.append(svg);
  wrapped.forEach((line,i)=>{const t=document.createElementNS(ns,"text");t.setAttribute("x","12");t.setAttribute("y",String(h+18+i*18));t.setAttribute("font-family","Arial, sans-serif");t.setAttribute("font-size",i===0?"14":"12");t.setAttribute("fill","#182433");t.textContent=line;root.append(t);});
  return {source:new XMLSerializer().serializeToString(root),width,height:h+footer,title};
 }
 async function exportChart(chart,host,format){
  try{
   const s=exportSvg(chart,host),blob=new Blob([s.source],{type:"image/svg+xml;charset=utf-8"}),name=reportName(s.title);
   if(format==="svg")downloadBlob(blob,name+".svg");
   else{
    const url=URL.createObjectURL(blob);
    try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement("canvas");canvas.width=s.width*3;canvas.height=s.height*3;const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!png)throw Error("PNG conversion failed");downloadBlob(png,name+".png");}finally{URL.revokeObjectURL(url);}
   }
   $("reportStatus").textContent="Prepared "+format.toUpperCase()+" for "+s.title+".";
  }catch(e){$("reportStatus").textContent="Chart export failed: "+e.message;}
 }

 function makeChart(host){const c=echarts.init(host,AnalyticsTheme.name,{renderer:"svg"});charts.push(c);const previous=host.previousElementSibling;if(previous?.classList.contains("chart-export-actions"))previous.remove();const toolbar=el("div",undefined,"chart-export-actions");for(const format of ["svg","png"]){const b=el("button",format.toUpperCase());b.type="button";b.onclick=()=>exportChart(c,host,format);toolbar.append(b);}host.before(toolbar);return c;}
 function fallback(host,groups,n){
  host.replaceChildren();
  if(!n){host.append(el("p","No publications in the filtered corpus.","analytics-empty"));return;}
  const list=el("div",undefined,"overview-fallback");
  for(const g of groups){const row=el("div",undefined,"overview-fallback-row"),track=el("div",undefined,"overview-track"),fill=el("div",undefined,"overview-fill");fill.style.width=(g.percent||0)+"%";fill.style.backgroundColor=tone[g.name]||"#206bc4";track.append(fill);row.append(el("span",pretty(g.name)),el("strong",g.value+" · "+pct(g.percent)),track);list.append(row);}
  host.append(list);
 }
 function donut(id,groups,n){
  const host=$(id);host.replaceChildren();
  if(!n||!window.echarts){fallback(host,groups,n);return;}
  const chart=makeChart(host);
  chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>p.name+": "+p.value+" ("+p.percent+"%)"},
   title:{text:String(n),subtext:"Publications",left:"center",top:"29%",textStyle:{fontSize:26,fontWeight:650},subtextStyle:{fontSize:12}},
   legend:{type:"scroll",bottom:4,left:"center",textStyle:{fontSize:12}},
   series:[{type:"pie",radius:["48%","72%"],center:["50%","39%"],minAngle:0,label:{show:false},emphasis:{label:{show:false}},data:groups.filter(g=>g.value).map((g,i)=>({name:pretty(g.name),value:g.value,itemStyle:{color:tone[g.name]||AnalyticsTheme.colors[i%AnalyticsTheme.colors.length]}}))}]});
  const detail=el("div",undefined,"overview-data-table");
  for(const g of groups.filter(g=>g.value)){const row=el("div",undefined,"overview-data-row");row.append(el("span",pretty(g.name)),el("strong",g.value+" · "+pct(g.percent)));detail.append(row);}
  host.after(detail);
 }
 function renderOverview(rows){
  const o=AnalyticsCore.overview(rows),host=$("overviewKpis");host.replaceChildren();
  const cards=[
   ["Publications",o.n,"Unique works in current filter",null],
   ["Direct prior art",o.primary,"Primary role P1",null],
   ["Core literature",o.core,"Reading priority: core",null],
   ["Classification coverage",pct(o.coverage.classification),o.complete+" / "+o.n+" with K, C and P",o.coverage.classification],
   ["Abstract coverage",pct(o.coverage.abstract),o.abstract+" / "+o.n+" with abstract",o.coverage.abstract],
   ["Full-text reviewed",pct(o.coverage.reviewed),o.reviewed+" / "+o.n+" reviewed or verified",o.coverage.reviewed]
  ];
  cards.forEach(([label,value,sub,progress],i)=>{
   const card=el("div",undefined,"card overview-kpi"),body=el("div",undefined,"card-body");
   body.append(el("div",label,"overview-kpi-label"),el("div",String(value),"overview-kpi-value"),el("div",sub,"overview-kpi-sub"));
   if(i>=3){const track=el("div",undefined,"overview-track"),fill=el("div",undefined,"overview-fill");fill.style.width=(progress||0)+"%";track.append(fill);body.append(track);}
   card.append(body);host.append(card);
  });
  $("overviewClassificationNote").textContent="Classification: "+o.complete+" complete · "+o.partial+" partial · "+o.unclassified+" unassigned. All percentages use the current filtered corpus (N = "+o.n+").";
  for(const id of ["overviewTypes","overviewPriority"]){const next=$(id).nextElementSibling;if(next?.classList.contains("overview-data-table"))next.remove();}
  donut("overviewTypes",o.types,o.n);donut("overviewPriority",o.priority,o.n);
  const e=$("overviewEvidence");e.replaceChildren();
  if(!o.n||!window.echarts){fallback(e,o.evidence,o.n);return;}
  const chart=makeChart(e),groups=o.evidence.slice().reverse();
  chart.setOption({animation:false,tooltip:{trigger:"axis",renderMode:"richText",axisPointer:{type:"shadow"}},grid:{left:12,right:52,top:16,bottom:24,containLabel:true},xAxis:{type:"value",minInterval:1,max:o.n},yAxis:{type:"category",data:groups.map(g=>pretty(g.name))},series:[{name:"Publications",type:"bar",barMaxWidth:25,label:{show:true,position:"right",formatter:p=>p.value+" ("+pct(groups[p.dataIndex].percent)+")"},data:groups.map(g=>({value:g.value,itemStyle:{color:tone[g.name]||"#206bc4",borderRadius:[0,4,4,0]}}))}]});
 }


 const trendNames={k:["Target platform & architecture","Protected assets","Security properties","Threats & attack mechanisms","Attacker model","Attack surfaces & system states","MTD transformation mechanisms","Movement & runtime control","Complementary security mechanisms","Security effectiveness","Performance & resource efficiency","Correctness & operational constraints"],c:["Theory & formal model","Attack & vulnerability analysis","Security mechanism","Architecture & implementation","Evaluation & verification method","Survey & knowledge synthesis"],p:["Direct prior art","Attack / security problem evidence","Security mechanism comparator","Correctness / architecture foundation","Evaluation / methodology foundation"]};
 const trendLabel=(field,name)=>{const i=(Catalogue.domains[field]||[]).indexOf(name);return i>=0?name+" · "+trendNames[field][i]:name==="Unassigned"?name:field==="concepts"?name:pretty(name);};
 const colorFor=(field,name)=>{const i=(Catalogue.domains[field]||[]).indexOf(name);if(i>=0)return AnalyticsTheme.colors[i%AnalyticsTheme.colors.length];let hash=0;for(const ch of name)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;return name==="Unassigned"?"#94a3b8":AnalyticsTheme.colors[hash%AnalyticsTheme.colors.length];};
 function options(id,items,value){const n=$(id);n.replaceChildren();for(const item of items){const o=el("option",item.label||item.value);o.value=item.value;n.append(o);}if(items.some(x=>x.value===value))n.value=value;n.disabled=!items.length;}
 function paperListItem(r,works){
  const item=el("div",undefined,"trend-paper-item"),title=el("button",(r.year||"—")+" - "+(r.title||r.bib_key||"(Untitled)"),"paper-title-link");
  title.type="button";title.onclick=()=>{if(openPaper)openPaper(r,works);};
  const summary=Catalogue.noteSummary(r.notes);
  item.append(title,el("div",summary||"No summary recorded.",summary?"publication-summary":"publication-summary missing"));
  return item;
 }

 function renderDrilldown(){
  const host=$("trendDrilldown");host.replaceChildren();
  if(!trendResult||!trendChoice){host.append(el("p","Select at least one series and a year.","analytics-empty"));return;}
  const s=trendResult.series.find(x=>x.name===trendChoice.name),i=trendResult.years.indexOf(trendChoice.year);
  if(!s||i<0){host.append(el("p","No selected point.","analytics-empty"));return;}
  const works=AnalyticsCore.trendWorks(trendResult,s.name,trendChoice.year);
  const value=s.values[i],metric=trendResult.mode==="relative"?(value===null?"Undefined (no publications)":value.toFixed(1)+"%"):String(value);
  const heading=el("div",undefined,"trend-result-heading");
  heading.append(el("strong",trendLabel($("trendDimension").value,s.name)+" · "+trendChoice.year),el("span",metric+" · "+works.length+" publications"));
  host.append(heading);
  if(trendResult.mode==="relative")host.append(el("p","Denominator: "+trendResult.totals[i]+" unique publications in this year.","analytics-note"));
  if(!works.length){host.append(el("p","No matching publications.","analytics-empty"));return;}
  const list=el("div",undefined,"trend-paper-list");
  for(const r of works)list.append(paperListItem(r,works));
  host.append(list);
 }
 function renderTrends(rows,primary){
  const field=$("trendDimension").value,mode=$("trendMode").value,available=AnalyticsCore.trendOptions(rows,field,primary),allYears=AnalyticsCore.years(rows);
  if(trendField!==field){trendField=field;trendSelected=available.filter(x=>x.count>0).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,3).map(x=>x.name);trendVisible=null;trendChoice=null;}
  trendSelected=trendSelected.filter(v=>available.some(x=>x.name===v));
  const oldStart=trendRange?.[0],oldEnd=trendRange?.[1];
  let start=allYears.includes(oldStart)?oldStart:allYears[0],end=allYears.includes(oldEnd)?oldEnd:allYears.at(-1);
  if(start>end){if(document.activeElement===$("trendStart"))end=start;else start=end;}
  options("trendStart",allYears.map(value=>({value})),start);options("trendEnd",allYears.map(value=>({value})),end);
  trendRange=[start,end];
  const selector=$("trendSeries");selector.replaceChildren();
  for(const entry of available){
   const label=el("label",undefined,"trend-series-item"),cb=el("input");cb.type="checkbox";cb.checked=trendSelected.includes(entry.name);
   const dot=el("span",undefined,"trend-dot");dot.style.backgroundColor=colorFor(field,entry.name);
   cb.onchange=()=>{if(cb.checked&&!trendSelected.includes(entry.name)&&trendSelected.length>=12){cb.checked=false;$("trendScope").textContent="Select up to 12 series for readability.";return;}trendSelected=cb.checked?[...trendSelected,entry.name]:trendSelected.filter(x=>x!==entry.name);trendVisible=null;render(lastRows,lastPrimary,legacyRender);};
   label.append(cb,dot,el("span",trendLabel(field,entry.name)),el("small",String(entry.count)));selector.append(label);
  }
  trendResult=AnalyticsCore.trend(rows,{field,selected:trendSelected,primary,mode,start,end});
  const t=trendResult,host=$("trendChart");host.replaceChildren();
  $("trendScope").textContent=t.inRange+" / "+t.n+" publications in selected years · "+t.unknown+" missing/invalid year · "+(primary?"Primary P only":"Any P role");
  $("trendMethod").textContent=mode==="cumulative"?"Cumulative count starts at the selected first year; not lifetime totals.":mode==="relative"?"Relative frequency = matching unique works / all unique works in the same filtered year. No denominator means undefined; multi-label series may exceed 100% in sum.":"Annual count of unique works. Years with no records inside the selected interval are shown as zero.";
  options("trendInspectSeries",t.series.map(s=>({value:s.name,label:trendLabel(field,s.name)})),trendChoice?.name||t.series[0]?.name);
  options("trendInspectYear",t.years.map(value=>({value})),trendChoice?.year||t.years.at(-1));
  trendChoice=t.series.length&&t.years.length?{name:$("trendInspectSeries").value,year:$("trendInspectYear").value}:null;
  renderDrilldown();
  if(!t.years.length||!t.series.length){host.append(el("p",!t.years.length?"No valid publication years.":"Select a series to compare.","analytics-empty"));return;}
  if(!window.echarts){
   const table=el("table",undefined,"trend-fallback-table"),thead=el("thead"),tr=el("tr");tr.append(el("th","Year"));for(const s of t.series)tr.append(el("th",trendLabel(field,s.name)));thead.append(tr);table.append(thead);const body=el("tbody");
   t.years.forEach((y,i)=>{const row=el("tr");row.append(el("th",y));t.series.forEach(s=>{const cell=el("td"),b=el("button",s.values[i]===null?"—":mode==="relative"?s.values[i].toFixed(1)+"%":String(s.values[i]));b.type="button";b.onclick=()=>{trendChoice={name:s.name,year:y};$("trendInspectSeries").value=s.name;$("trendInspectYear").value=y;renderDrilldown();};cell.append(b);row.append(cell);});body.append(row);});table.append(body);host.append(table);return;
  }
  const chart=makeChart(host);
  const series=t.series.map(s=>({name:trendLabel(field,s.name),type:"line",data:s.values.map((value,i)=>({value,count:s.counts[i]})),connectNulls:false,showSymbol:true,symbolSize:6,lineStyle:{width:2.5},itemStyle:{color:colorFor(field,s.name)}}));
  chart.setOption({animation:false,tooltip:{trigger:"axis",renderMode:"richText",formatter:params=>[String(params[0]?.axisValue||""),...params.map(p=>p.seriesName+": "+(p.value===null?"—":mode==="relative"?Number(p.value).toFixed(1)+"%":p.value))].join("\n")},legend:{type:"scroll",top:0,selected:trendVisible||{}},grid:{left:58,right:24,top:65,bottom:82},xAxis:{type:"category",data:t.years,boundaryGap:false},yAxis:{type:"value",min:0,...(mode==="relative"?{max:100,axisLabel:{formatter:"{value}%"}}:{minInterval:1})},dataZoom:[{type:"inside",start:trendZoom?.[0]??0,end:trendZoom?.[1]??100},{type:"slider",bottom:12,height:24,start:trendZoom?.[0]??0,end:trendZoom?.[1]??100}],series});
  chart.on("legendselectchanged",p=>{trendVisible=p.selected;});
  chart.on("datazoom",p=>{const z=p.batch?.[0]||p;if(Number.isFinite(z.start)&&Number.isFinite(z.end))trendZoom=[z.start,z.end];});
  chart.on("click",p=>{if(p.componentType!=="series")return;const s=t.series[p.seriesIndex],year=t.years[p.dataIndex];if(!s||!year)return;trendChoice={name:s.name,year};$("trendInspectSeries").value=s.name;$("trendInspectYear").value=year;renderDrilldown();});
 }


 const classTitles={k:"Scientific content — K",c:"Scientific contribution — C",p:"Research role — P",category:"Reading priority",evidence:"Evidence status"};
 const className=(field,name)=>Catalogue.domains[field]?trendLabel(field,name):pretty(name);
 function selectClass(field,name){classChoice={field,name};renderClassResults();}
 function renderClassResults(){
  if(!classResult)return;
  const host=$("classificationResults"),d=classResult.dimensions[classChoice.field];host.replaceChildren();
  $("classificationDimension").value=classChoice.field;
  options("classificationLabel",d.groups.map(g=>({value:g.name,label:className(classChoice.field,g.name)})),classChoice.name);
  classChoice.name=$("classificationLabel").value;
  const group=d.groups.find(g=>g.name===classChoice.name);
  if(!group)return;
  const heading=el("div",undefined,"trend-result-heading");
  heading.append(el("strong",className(classChoice.field,group.name)),el("span",group.count+" / "+classResult.n+" publications · "+pct(group.percent)));host.append(heading);
  if(!group.matches.length){host.append(el("p","No matching publications.","analytics-empty"));return;}
  const list=el("div",undefined,"trend-paper-list");
  for(const r of group.matches)list.append(paperListItem(r,group.matches));
  host.append(list);
 }
 function renderClassification(rows,primary){
  classResult=AnalyticsCore.classification(rows,primary);
  const {n,dimensions}=classResult,coverage=$("classificationCoverage"),host=$("classificationCharts");
  coverage.replaceChildren();host.replaceChildren();
  for(const field of ["k","c","p"]){
   const d=dimensions[field],card=el("div",undefined,"card overview-kpi"),body=el("div",undefined,"card-body");
   const track=el("div",undefined,"overview-track"),fill=el("div",undefined,"overview-fill");fill.style.width=(d.coverage||0)+"%";track.append(fill);
   body.append(el("div",field.toUpperCase()+" coverage","overview-kpi-label"),el("div",pct(d.coverage),"overview-kpi-value"),el("div",d.assigned+" / "+n+" assigned · "+d.assignments+" label assignments","overview-kpi-sub"),track);card.append(body);coverage.append(card);
  }
  const percentMode=$("classificationMeasure").value==="percent",sort=$("classificationOrder").value;
  for(const field of ["k","c","p","category","evidence"]){
   const d=dimensions[field],single=field==="category"||(field==="p"&&primary),card=el("section",undefined,"card analytics-card classification-card"+(field==="k"?" classification-wide":"")),body=el("div",undefined,"card-body");
   const title=classTitles[field]+(field==="p"?(primary?" · Primary only":" · Any role"):"");
   body.append(el("h3",title),el("p",d.assigned+" assigned · "+(n-d.assigned)+" unassigned"+(Catalogue.domains[field]?" · "+d.assignments+" label assignments":""),"analytics-note"));
   let groups=d.groups.slice();
   if(sort==="count")groups.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
   const chartHost=el("div",undefined,"classification-chart");
   chartHost.style.height=(single?300:Math.max(250,groups.length*34+70))+"px";
   body.append(chartHost);card.append(body);host.append(card);
   const value=g=>percentMode?g.percent:g.count;
   const color=g=>g.name==="Unassigned"?"#94a3b8":Catalogue.domains[field]?colorFor(field,g.name):tone[g.name]||"#206bc4";
   if(!n||!window.echarts){chartHost.style.height="auto";if(!n)chartHost.append(el("p","No publications in the filtered corpus.","analytics-empty"));}
   else {
    const chart=makeChart(chartHost);
    if(single){
     chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>{const g=groups[p.dataIndex];return className(field,g.name)+": "+g.count+" ("+pct(g.percent)+")";}},title:{text:String(n),subtext:"Publications",left:"center",top:"38%",textStyle:{fontSize:26}},series:[{type:"pie",radius:["48%","73%"],label:{show:false},data:groups.map(g=>({name:className(field,g.name),value:value(g),itemStyle:{color:color(g)}}))}]});
    }else{
     // Full group names are visible in the accompanying table; wrap labels on the chart.
     const wrap=s=>s.split(" ").reduce((lines,w)=>{const i=lines.length-1;if(lines[i].length+w.length>30&&lines[i])lines.push(w);else lines[i]+=(lines[i]?" ":"")+w;return lines;},[""]).join("\n");
     chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>{const g=groups[p.dataIndex];return className(field,g.name)+": "+g.count+" ("+pct(g.percent)+")";}},grid:{left:8,right:65,top:12,bottom:30,containLabel:true},xAxis:{type:"value",min:0,max:percentMode?100:n,...(percentMode?{axisLabel:{formatter:"{value}%"}}:{minInterval:1})},yAxis:{type:"category",inverse:true,data:groups.map(g=>className(field,g.name)),axisLabel:{interval:0,formatter:wrap,fontSize:11}},series:[{type:"bar",barMaxWidth:20,label:{show:true,position:"right",formatter:p=>percentMode?p.value.toFixed(1)+"%":String(p.value)},data:groups.map(g=>({value:value(g),itemStyle:{color:color(g),borderRadius:[0,4,4,0]}}))}]});
    }
    chart.on("click",p=>{if(p.componentType==="series"&&groups[p.dataIndex])selectClass(field,groups[p.dataIndex].name);});
   }
   const table=el("div",undefined,"classification-data");
   for(const g of groups){
    const row=el("button",undefined,"classification-data-row");row.type="button";row.onclick=()=>selectClass(field,g.name);
    const dot=el("span",undefined,"trend-dot");dot.style.backgroundColor=color(g);
    row.append(dot,el("span",className(field,g.name)),el("strong",String(g.count)),el("span",pct(g.percent)));table.append(row);
   }
   body.append(table);
  }
  renderClassResults();
 }


 function matrixName(field,name){return field==="year"?name:className(field,name);}
 function selectMatrix(a,b){
  matrixChoice={a,b};$("matrixRow").value=a;$("matrixColumn").value=b;
  renderMatrixResults();
  $("matrixOut").querySelectorAll("button[data-row]").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.row===a&&el.dataset.column===b)));
 }
 function renderMatrixResults(){
  const m=matrixResult,host=$("matrixResults");host.replaceChildren();
  if(!m||!matrixChoice){host.append(el("p","No intersection selected.","analytics-empty"));return;}
  const i=m.xs.indexOf(matrixChoice.a),j=m.ys.indexOf(matrixChoice.b);if(i<0||j<0)return;
  const c=m.cells[i][j],heading=el("div",undefined,"trend-result-heading");
  heading.append(el("strong",matrixName(m.x,m.xs[i])+" × "+matrixName(m.y,m.ys[j])),el("span",c.count+" publications"));host.append(heading);
  const details=el("div",undefined,"matrix-metrics");
  for(const [label,value] of [["Corpus share",pct(c.percent)],["Row share",pct(c.rowPercent)],["Row group",m.rowTotals[i]],["Column group",m.columnTotals[j]]]){
   const box=el("div",undefined,"matrix-metric");box.append(el("small",label),el("strong",String(value)));details.append(box);
  }host.append(details);
  if(!c.matches.length){host.append(el("p","No matching publications in the current corpus.","analytics-empty"));return;}
  const list=el("div",undefined,"trend-paper-list");
  for(const r of c.matches)list.append(paperListItem(r,c.matches));host.append(list);
 }
 function renderCorrelation(rows,primary){
  const [x,y]=$("matrix").value.toLowerCase().split(" × "),measure=$("matrixMeasure").value,showLabels=$("matrixLabels").checked;
  const m=matrixResult=AnalyticsCore.correlation(rows,x,y,primary,{includeUnknown:$("matrixUnknown").checked});
  const host=$("matrixChart"),tableHost=$("matrixOut");host.replaceChildren();tableHost.replaceChildren();
  $("matrixScope").textContent="N = "+m.n+" unique filtered publications · Row unassigned: "+m.unknownX+" · Column unassigned: "+m.unknownY+" · "+(primary?"Primary P":"Any P role");
  $("matrixMethod").textContent=(measure==="count"?"Each cell counts unique works in both groups.":measure==="percent"?"Each cell = intersection / all filtered unique works × 100%.":"Each cell = intersection / unique works in its row group × 100%. Zero denominator is undefined.")+" Multi-label totals can overlap. Empty cells do not establish research gaps.";
  const val=c=>c[measure],display=v=>v===null?"—":measure==="count"?String(v):v.toFixed(1)+"%";
  options("matrixRow",m.xs.map(value=>({value,label:matrixName(x,value)})),matrixChoice?.a);
  options("matrixColumn",m.ys.map(value=>({value,label:matrixName(y,value)})),matrixChoice?.b);
  if(!m.xs.length||!m.ys.length){matrixChoice=null;host.append(el("p","No axis values in the selected corpus.","analytics-empty"));renderMatrixResults();return;}
  matrixChoice={a:$("matrixRow").value,b:$("matrixColumn").value};
  const max=measure==="count"?Math.max(1,...m.cells.flat().map(c=>c.count)):100;
  const table=el("table",undefined,"heat matrix-accessible"),head=el("tr"),thead=el("thead");head.append(el("th",x.toUpperCase()+" / "+y.toUpperCase()));for(const b of m.ys){const th=el("th",b);th.title=matrixName(y,b);head.append(th);}thead.append(head);table.append(thead);
  const tbody=el("tbody");
  m.xs.forEach((a,i)=>{const tr=el("tr"),th=el("th",a);th.title=matrixName(x,a);tr.append(th);m.ys.forEach((b,j)=>{const c=m.cells[i][j],td=el("td"),button=el("button",display(val(c)));button.type="button";button.dataset.row=a;button.dataset.column=b;button.title=matrixName(x,a)+" × "+matrixName(y,b)+": "+c.count+" works";button.onclick=()=>selectMatrix(a,b);td.append(button);tr.append(td);});tbody.append(tr);});table.append(tbody);tableHost.append(table);
  if(!window.echarts||!m.n){host.style.height="auto";host.append(el("p",m.n?"ECharts unavailable. Use the interactive data table below.":"No publications in the filtered corpus.","analytics-empty"));$("matrixOut").parentElement.open=true;selectMatrix(matrixChoice.a,matrixChoice.b);return;}
  host.style.height=Math.max(350,m.xs.length*38+125)+"px";
  const points=[];m.cells.forEach((row,i)=>row.forEach((c,j)=>points.push({value:[j,i,val(c)??0],undefinedValue:val(c)===null,itemStyle:val(c)===null?{color:"#e2e8f0"}:undefined})));
  const chart=makeChart(host);
  chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>{const [j,i]=p.data.value,c=m.cells[i][j];return matrixName(x,m.xs[i])+" × "+matrixName(y,m.ys[j])+"\n"+c.count+" publications\nCorpus: "+pct(c.percent)+" · Row: "+pct(c.rowPercent);}},grid:{left:72,right:25,top:35,bottom:90},xAxis:{type:"category",data:m.ys,position:"top",axisLabel:{interval:0,rotate:m.ys.length>10?40:0},splitArea:{show:true}},yAxis:{type:"category",data:m.xs,inverse:true,axisLabel:{interval:0},splitArea:{show:true}},visualMap:{min:0,max,dimension:2,orient:"horizontal",left:"center",bottom:8,calculable:false,inRange:{color:["#f2f7f7","#b5dcd8","#56a9a2","#087a74","#064e4b"]},text:[measure==="count"?String(max):"100%","0"]},...(m.ys.length>12?{dataZoom:[{type:"inside",xAxisIndex:0},{type:"slider",xAxisIndex:0,bottom:48,height:16,start:0,end:Math.min(100,1200/m.ys.length)}]}:{}),series:[{type:"heatmap",data:points,label:{show:showLabels,formatter:p=>p.data.undefinedValue?"—":display(p.data.value[2]),color:"#172b38",textBorderColor:"#ffffff",textBorderWidth:2,fontSize:11},itemStyle:{borderColor:"#ffffff",borderWidth:2},emphasis:{itemStyle:{borderColor:"#206bc4",borderWidth:3}}}]});
  chart.on("click",p=>{if(p.componentType!=="series")return;const [j,i]=p.data.value;selectMatrix(m.xs[i],m.ys[j]);});
  selectMatrix(matrixChoice.a,matrixChoice.b);
 }


 function selectPublicationGroup(key){
  pubChoice=key;$("pubInspect").value=key;
  const host=$("pubResults"),group=pubItems.get(key);host.replaceChildren();
  if(!group){host.append(el("p","No group selected.","analytics-empty"));return;}
  const heading=el("div",undefined,"trend-result-heading");heading.append(el("strong",group.label),el("span",group.matches.length+" publications"));host.append(heading);
  if(!group.matches.length){host.append(el("p","No matching publications.","analytics-empty"));return;}
  const list=el("div",undefined,"trend-paper-list");
  for(const r of group.matches)list.append(paperListItem(r,group.matches));host.append(list);
 }
 function renderPublications(rows){
  const d=AnalyticsCore.publicationAnalytics(rows),n=d.n,limit=Number($("pubLimit").value),percentMode=$("pubMeasure").value==="percent";
  const host=$("pubCharts"),kpis=$("pubKpis");host.replaceChildren();kpis.replaceChildren();pubItems=new Map();
  const known=d.venues.filter(g=>g.name!=="Unassigned"),available=d.abstracts.find(g=>g.name==="Available").count,reviewed=d.evidence.filter(g=>["fulltext_reviewed","evidence_verified"].includes(g.name)).reduce((s,g)=>s+g.count,0);
  const share=count=>n?100*count/n:null,metric=count=>percentMode?(share(count)??0):count,display=count=>percentMode?pct(share(count)):String(count);
  $("pubScope").textContent="N = "+n+" unique filtered works · "+d.unknownYears+" missing/invalid years · Venue uses journal, booktitle, publisher or institution in that order (exact recorded names).";
  for(const [label,value,sub] of [["Recorded venues",known.length,"Distinct recorded source names"],["Abstract coverage",pct(share(available)),available+" / "+n+" available"],["Reviewed / verified",pct(share(reviewed)),reviewed+" / "+n+" recorded evidence level"]]){
   const card=el("div",undefined,"card overview-kpi"),body=el("div",undefined,"card-body");body.append(el("div",label,"overview-kpi-label"),el("div",String(value),"overview-kpi-value"),el("div",sub,"overview-kpi-sub"));card.append(body);kpis.append(card);
  }
  const register=(kind,name,matches)=>{const key=JSON.stringify([kind,name]);pubItems.set(key,{label:kind+" · "+name,matches});return key;};
  const card=(title,note,wide=false,height=300)=>{const shell=el("section",undefined,"card analytics-card"+(wide?" classification-wide":"")),body=el("div",undefined,"card-body"),chartHost=el("div",undefined,"classification-chart");chartHost.style.height=height+"px";body.append(el("h3",title),el("p",note,"analytics-note"),chartHost);shell.append(body);host.append(shell);return {body,chartHost};};
  const dataRows=(body,groups)=>{const table=el("div",undefined,"classification-data");for(const g of groups){const b=el("button",undefined,"classification-data-row"),dot=el("span",undefined,"trend-dot");b.type="button";dot.style.backgroundColor=g.color;b.append(dot,el("span",g.label),el("strong",String(g.count)),el("span",pct(share(g.count))));b.onclick=()=>selectPublicationGroup(g.key);table.append(b);}body.append(table);};
  const distribution=(title,note,groups,{pie=false,wide=false,kind=title}={})=>{
   const items=groups.map((g,i)=>({...g,label:pretty(g.name),key:register(kind,g.name,g.matches),color:tone[g.name]||AnalyticsTheme.colors[i%AnalyticsTheme.colors.length]}));
   const {body,chartHost}=card(title,note,wide,pie?270:Math.max(250,items.length*35+65));dataRows(body,items);
   if(!n||!window.echarts){chartHost.style.height="auto";if(!n)chartHost.append(el("p","No publications.","analytics-empty"));return;}
   const chart=makeChart(chartHost),data=items.map(g=>({name:g.label,value:metric(g.count),itemStyle:{color:g.color}}));
   const tooltip={trigger:"item",renderMode:"richText",formatter:p=>{const g=items[p.dataIndex];return g.label+": "+g.count+" ("+pct(share(g.count))+")";}};
   if(pie)chart.setOption({animation:false,tooltip,title:{text:String(n),subtext:"Publications",left:"center",top:"38%",textStyle:{fontSize:26}},series:[{type:"pie",radius:["48%","73%"],label:{show:false},data}]});
   else chart.setOption({animation:false,tooltip,grid:{left:10,right:65,top:12,bottom:24,containLabel:true},xAxis:{type:"value",min:0,max:percentMode?100:n,axisLabel:percentMode?{formatter:"{value}%"}:{},minInterval:percentMode?undefined:1},yAxis:{type:"category",inverse:true,data:items.map(g=>g.label),axisLabel:{interval:0,width:240,overflow:"truncate"}},series:[{type:"bar",barMaxWidth:23,data,label:{show:true,position:"right",formatter:p=>display(items[p.dataIndex].count)}}]});
   chart.on("click",p=>{if(p.componentType==="series"&&items[p.dataIndex])selectPublicationGroup(items[p.dataIndex].key);});
  };
  const top=known.slice(0,limit),rest=known.slice(limit).flatMap(g=>g.matches),unknown=d.venues.find(g=>g.name==="Unassigned");
  const venueGroups=[...top,...(rest.length?[{name:"Other recorded venues",matches:rest,count:rest.length}]:[]),...(unknown?[unknown]:[])];
  distribution("Top publication venues","Exact source names; remaining and missing venues shown separately.",venueGroups,{wide:true,kind:"Venue"});
  distribution("Publication types","All recorded publication types, including unknown.",d.types,{pie:true});
  distribution("Abstract availability","Presence of text, not evidence of having read it.",d.abstracts,{pie:true});
  distribution("Evidence status","Recorded level of review, not a publication quality score.",d.evidence,{wide:true});
  const {body,chartHost}=card("Venue trends","Top five recorded venues by total count; annual counts only, zero-filled years.",true,370);
  const timelines=d.timelines.filter(g=>top.slice(0,5).some(v=>v.name===g.name));
  const trendItems=timelines.map(g=>({...g,keys:g.points.map(p=>register("Venue year",g.name+" · "+p.year,p.matches))}));
  if(n&&window.echarts&&d.years.length&&trendItems.length){
   const chart=makeChart(chartHost);chart.setOption({animation:false,tooltip:{trigger:"axis",renderMode:"richText"},legend:{type:"scroll",top:0},grid:{left:55,right:25,top:55,bottom:55},xAxis:{type:"category",data:d.years},yAxis:{type:"value",minInterval:1},dataZoom:[{type:"inside"}],series:trendItems.map(g=>({name:g.name,type:"line",data:g.points.map(p=>p.count),symbolSize:5}))});
   chart.on("click",p=>{const g=trendItems[p.seriesIndex];if(p.componentType==="series"&&g?.keys[p.dataIndex])selectPublicationGroup(g.keys[p.dataIndex]);});
  }else{chartHost.style.height="auto";chartHost.append(el("p",d.years.length?"Select venue-year results below.":"No valid years.","analytics-note"));}
  const pe=card("Reading priority × evidence","Each segment counts works with both recorded values. Percent mode uses the whole filtered corpus, not row totals.",true,340);
  const levels=d.evidence.map(g=>g.name),priority=d.priorityEvidence;
  const keys=levels.map(level=>priority.map(g=>register("Priority × evidence",pretty(g.name)+" × "+pretty(level),g.groups.find(x=>x.name===level).matches)));
  if(n&&window.echarts){const chart=makeChart(pe.chartHost);chart.setOption({animation:false,tooltip:{trigger:"axis",renderMode:"richText"},legend:{type:"scroll",top:0},grid:{left:15,right:30,top:60,bottom:30,containLabel:true},xAxis:{type:"value",max:percentMode?100:n,axisLabel:percentMode?{formatter:"{value}%"}:{}},yAxis:{type:"category",inverse:true,data:priority.map(g=>pretty(g.name))},series:levels.map(level=>({name:pretty(level),type:"bar",stack:"priority",itemStyle:{color:tone[level]||"#94a3b8"},data:priority.map(g=>metric(g.groups.find(x=>x.name===level).count))}))});chart.on("click",p=>{if(p.componentType==="series"&&keys[p.seriesIndex]?.[p.dataIndex])selectPublicationGroup(keys[p.seriesIndex][p.dataIndex]);});}
  else{pe.chartHost.style.height="auto";pe.chartHost.append(el("p","Inspect intersections using the selector below.","analytics-note"));}
  options("pubInspect",[...pubItems].map(([value,g])=>({value,label:g.label+" ("+g.matches.length+")"})),pubChoice);
  selectPublicationGroup($("pubInspect").value);
 }


 function selectConcept(key){
  conceptChoice=key;$("conceptInspect").value=key;
  const host=$("conceptResults"),g=conceptItems.get(key);host.replaceChildren();
  if(!g){host.append(el("p","No concept selected.","analytics-empty"));return;}
  const heading=el("div",undefined,"trend-result-heading");heading.append(el("strong",g.label),el("span",g.matches.length+" publications"));host.append(heading);
  if(!g.matches.length){host.append(el("p","No matching publications.","analytics-empty"));return;}
  const list=el("div",undefined,"trend-paper-list");
  for(const r of g.matches)list.append(paperListItem(r,g.matches));host.append(list);
 }
 function renderConcepts(rows){
  const positive=id=>Math.max(1,Math.min(99999,Math.floor(Number($(id).value)||1)));
  const limit=Number($("conceptLimit").value),minFrequency=positive("conceptMin"),minPair=positive("conceptPair"),jaccard=$("conceptMeasure").value==="jaccard";
  $("conceptMin").value=minFrequency;$("conceptPair").value=minPair;
  const d=AnalyticsCore.conceptAnalytics(rows,{limit,minFrequency,minPair}),host=$("conceptCharts"),kpis=$("conceptKpis");
  host.replaceChildren();kpis.replaceChildren();conceptItems=new Map();
  $("conceptScope").textContent="N = "+d.n+" filtered works · "+d.nodes.length+" of "+d.distinct+" recorded concepts displayed · "+d.unknownYears+" missing/invalid years. Exact concept strings; no automatic synonym merging.";
  for(const [label,value,sub] of [["Distinct concepts",d.distinct,"Recorded terms"],["Concept coverage",pct(d.n?100*d.assigned/d.n:null),d.assigned+" / "+d.n+" works assigned"],["Network connections",d.edges.length,"Pairs meeting current thresholds"]]){
   const card=el("div",undefined,"card overview-kpi"),body=el("div",undefined,"card-body");body.append(el("div",label,"overview-kpi-label"),el("div",String(value),"overview-kpi-value"),el("div",sub,"overview-kpi-sub"));card.append(body);kpis.append(card);
  }
  const register=(kind,name,matches)=>{const key=JSON.stringify([kind,name]);conceptItems.set(key,{label:kind+" · "+name,matches});return key;};
  const card=(title,note,height)=>{const shell=el("section",undefined,"card analytics-card classification-wide"),body=el("div",undefined,"card-body"),chartHost=el("div",undefined,"classification-chart");chartHost.style.height=height+"px";body.append(el("h3",title),el("p",note,"analytics-note"),chartHost);shell.append(body);host.append(shell);return {body,chartHost};};
  const absent=(h,msg)=>{h.style.height="auto";h.append(el("p",msg,"analytics-empty"));};
  const keys=d.nodes.map(g=>register("Concept",g.name,g.matches));
  const pairKeys=d.cells.map((row,i)=>row.map((c,j)=>register("Pair",d.nodes[i].name+" × "+d.nodes[j].name,c.matches)));
  const trendKeys=d.timelines.slice(0,5).map(g=>g.points.map(q=>register("Concept year",g.name+" · "+q.year,q.matches)));
  const top=card("Top scientific concepts","Frequency counts unique publications per recorded concept. Shares can overlap.",Math.max(280,d.nodes.length*30+60));
  const table=el("div",undefined,"classification-data");
  d.nodes.forEach((g,i)=>{const b=el("button",undefined,"classification-data-row"),dot=el("span",undefined,"trend-dot");b.type="button";dot.style.backgroundColor="#0d9488";b.append(dot,el("span",g.name),el("strong",String(g.count)),el("span",pct(g.percent)));b.onclick=()=>selectConcept(keys[i]);table.append(b);});top.body.append(table);
  if(window.echarts&&d.nodes.length){
   const chart=makeChart(top.chartHost);chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>d.nodes[p.dataIndex].name+": "+p.value+" publications"},grid:{left:12,right:60,top:14,bottom:25,containLabel:true},xAxis:{type:"value",minInterval:1},yAxis:{type:"category",inverse:true,data:d.nodes.map(g=>g.name),axisLabel:{width:250,overflow:"truncate",interval:0}},series:[{type:"bar",barMaxWidth:21,data:d.nodes.map(g=>g.count),itemStyle:{color:"#0d9488",borderRadius:[0,4,4,0]},label:{show:true,position:"right"}}]});
   chart.on("click",p=>{if(p.componentType==="series")selectConcept(keys[p.dataIndex]);});
  }else absent(top.chartHost,d.nodes.length?"Use the concept list below.":"No concepts meet the selected threshold.");
  const network=card("Scientific concept network","Node size: publication frequency. Edge width: shared publications. Isolated concepts are retained; edges are undirected and do not imply causality.",540);
  if(window.echarts&&d.nodes.length){
   const chart=makeChart(network.chartHost),max=Math.max(1,...d.nodes.map(g=>g.count)),edgeMax=Math.max(1,...d.edges.map(g=>g.count));
   const data=d.nodes.map((g,i)=>({id:String(i),name:g.name,value:g.count,symbolSize:22+42*Math.sqrt(g.count/max),itemStyle:{color:"#206bc4"},label:{show:d.nodes.length<=15||i<8}}));
   const links=d.edges.map(e=>({source:String(e.source),target:String(e.target),value:e.count,lineStyle:{width:1+5*e.count/edgeMax,opacity:.5}}));
   chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>p.dataType==="edge"?d.nodes[Number(p.data.source)].name+" × "+d.nodes[Number(p.data.target)].name+"\n"+p.data.value+" shared publications":p.name+"\n"+p.value+" publications"},series:[{type:"graph",layout:"force",roam:true,draggable:true,data,links,force:{repulsion:260,edgeLength:[100,220],gravity:.08,layoutAnimation:false},label:{position:"right",fontSize:11,overflow:"truncate",width:150},emphasis:{focus:"adjacency",label:{show:true}},lineStyle:{color:"#64748b"}}]});
   chart.on("click",p=>{if(p.componentType!=="series")return;if(p.dataType==="edge")selectConcept(pairKeys[Number(p.data.source)][Number(p.data.target)]);else if(p.dataType==="node")selectConcept(keys[Number(p.data.id)]);});
  }else absent(network.chartHost,"Network requires local ECharts and at least one concept. Pair inspection remains available.");
  const matrix=card("Concept co-occurrence matrix",jaccard?"Jaccard = shared works / union of works containing either concept.":"Diagonal = concept frequency; off-diagonal = shared works. Network edge threshold does not filter this matrix.",Math.max(360,d.nodes.length*26+145));
  if(window.echarts&&d.nodes.length){
   const chart=makeChart(matrix.chartHost),points=[];d.cells.forEach((row,i)=>row.forEach((c,j)=>points.push([j,i,jaccard?c.jaccard:c.count])));
   const max=jaccard?1:Math.max(1,...d.nodes.map(g=>g.count)),names=d.nodes.map(g=>g.name);
   chart.setOption({animation:false,tooltip:{trigger:"item",renderMode:"richText",formatter:p=>{const [j,i]=p.value,c=d.cells[i][j];return names[i]+" × "+names[j]+"\n"+c.count+" shared works · Jaccard "+c.jaccard.toFixed(3);}},grid:{left:135,right:20,top:105,bottom:65},xAxis:{type:"category",data:names,position:"top",axisLabel:{interval:0,rotate:45,width:90,overflow:"truncate",fontSize:10}},yAxis:{type:"category",data:names,inverse:true,axisLabel:{interval:0,width:125,overflow:"truncate",fontSize:10}},visualMap:{min:0,max,dimension:2,orient:"horizontal",left:"center",bottom:5,inRange:{color:["#f2f7f7","#b5dcd8","#56a9a2","#087a74","#064e4b"]}},series:[{type:"heatmap",data:points,label:{show:names.length<=15,formatter:p=>jaccard?p.value[2].toFixed(2):String(p.value[2]),fontSize:10,color:"#172b38",textBorderColor:"#fff",textBorderWidth:2},itemStyle:{borderColor:"#fff",borderWidth:1}}]});
   chart.on("click",p=>{if(p.componentType==="series"){const [j,i]=p.value;selectConcept(pairKeys[i][j]);}});
  }else absent(matrix.chartHost,"Use the pair selector below to inspect shared publications.");
  const trend=card("Concept trends","Annual counts for the five most frequent displayed concepts; missing years excluded and gaps zero-filled.",360);
  if(window.echarts&&d.years.length&&d.nodes.length){
   const chart=makeChart(trend.chartHost),series=d.timelines.slice(0,5);
   chart.setOption({animation:false,tooltip:{trigger:"axis",renderMode:"richText"},legend:{type:"scroll",top:0},grid:{left:55,right:22,top:55,bottom:50},xAxis:{type:"category",data:d.years},yAxis:{type:"value",minInterval:1},dataZoom:[{type:"inside"}],series:series.map(g=>({name:g.name,type:"line",data:g.points.map(q=>q.count),symbolSize:5}))});
   chart.on("click",p=>{if(p.componentType==="series")selectConcept(trendKeys[p.seriesIndex][p.dataIndex]);});
  }else absent(trend.chartHost,"No chart available; dated results can be inspected below.");
  options("conceptInspect",[...conceptItems].map(([value,g])=>({value,label:g.label+" ("+g.matches.length+")"})),conceptChoice);selectConcept($("conceptInspect").value);
 }

 function render(rows,primary,legacy){
  lastRows=rows;lastPrimary=primary;legacyRender=legacy;dispose();
  document.querySelectorAll("[data-analytics-tab]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.analyticsTab===active));});
  const overview=active==="overview",correlation=active==="correlation";
  $("analyticsOverview").hidden=!overview;
  $("analyticsLegacy").hidden=overview||active==="trends"||active==="classification"||correlation||active==="publications"||active==="concepts";
  $("conceptAnalytics").hidden=active!=="concepts";
  $("publicationAnalytics").hidden=active!=="publications";
  $("classificationPanel").hidden=active!=="classification";
  $("overviewCharts").hidden=!overview;
  $("analyticsMatrix").hidden=!correlation;
  $("analyticsLine").hidden=!overview;
  $("researchTrends").hidden=active!=="trends";
  $("analyticsScope").textContent="Filtered corpus: "+Catalogue.uniqueRows(rows).length+" publications · "+(primary?"Primary P":"Any P role")+" · "+($("fpub").selectedOptions[0]?.textContent||"All publications");
  if(overview)renderOverview(rows);
  else if(active==="trends")renderTrends(rows,primary);
  else if(active==="classification")renderClassification(rows,primary);
  else if(correlation)renderCorrelation(rows,primary);
  else if(active==="publications")renderPublications(rows);
  else if(active==="concepts")renderConcepts(rows);
  else if(legacy)legacy(rows);
  // Preserve the established statistics until dedicated views are implemented.
  const groups={overview:["year","publication_type","category","evidence"],classification:["k","c","p","category","evidence"],concepts:["concepts"],publications:["venue","publication_type","year"],correlation:[]};
  $("charts").querySelectorAll("[data-dimension]").forEach(n=>n.hidden=!(groups[active]||[]).includes(n.dataset.dimension));
  const host=$("analyticsLineChart"),note=$("analyticsLineNote");
  if($("analyticsLine").hidden)return;
  const data=AnalyticsCore.annual(rows);
  note.textContent=data.unknown+" publication(s) without a valid year; excluded from timeline.";
  host.replaceChildren();
  if(!data.years.length){host.textContent="No dated publications in the filtered corpus.";return;}
  if(!window.echarts){host.textContent="Install local UI assets to enable ECharts. Existing distributions remain available.";return;}
  const chart=makeChart(host);
  chart.setOption({animation:false,tooltip:{trigger:"axis",renderMode:"richText"},legend:{bottom:0},grid:{left:48,right:24,top:24,bottom:64},xAxis:{type:"category",data:data.years,boundaryGap:false},yAxis:{type:"value",minInterval:1},series:[{name:"Publications",type:"line",data:data.total},{name:"Core literature",type:"line",data:data.core}]});
 }
 return {init,render,dispose};
})();
