"use strict";
(() => {
 const C=Catalogue, $=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const names={k:["Target Platform & Architecture","Protected Assets","Security Properties","Threats & Attack Mechanisms","Attacker Model","Attack Surfaces & System States","MTD Transformation Mechanisms","Movement & Runtime Control","Complementary Security Mechanisms","Security Effectiveness","Performance & Resource Efficiency","Correctness & Operational Constraints"],c:["Theory & Formal Model","Attack & Vulnerability Analysis","Security Mechanism","Architecture & Implementation","Evaluation & Verification Method","Survey & Knowledge Synthesis"],p:["Direct Prior Art","Attack & Security Problem Evidence","Security Mechanism Comparator","Correctness & Architecture Foundation","Evaluation & Methodology Foundation"]};
 const state=CatalogueState.create(C);
 // Read-only projection of the authoritative state; only syncState assigns these aliases.
 let rows,dirty,loaded,sourceName,revision;
 function syncState(s=state.snapshot()){rows=s.rows;dirty=s.dirty;loaded=s.loaded;sourceName=s.source.name;revision=s.revision;return s;}
 syncState();
 let editing=null,editCallback=null,editingConflicts=[],pending=[],lookupToken=0;
 let operationBusy=false,openToken=0,bibInputToken=0;
 let publicationTagEditor=null,workspace=null;
 let currentPaper=null,paperQueue=[],pageMode="list",returnToImport=false,abstractToken=0;
 const say=(message,cls="ok")=>{const n=$("message");n.textContent=message;n.className=cls;};
 const status=()=>{$("status").textContent=sourceName+(dirty?" · Changes not exported":"")+" · "+rows.length+" records";sessionControls();};
 function selectOptions(node,values,first="All",labeler=x=>x){const prev=node.value;node.replaceChildren();if(first!==null){const opt=el("option",first);opt.value="";node.append(opt);}for(const v of values){const opt=el("option",labeler(v));opt.value=v;node.append(opt);}if([...node.options].some(x=>x.value===prev))node.value=prev;}
 for(const f of ["k","c","p"])selectOptions($("f"+f),[...C.domains[f],"__unassigned"],"All",x=>x==="__unassigned"?"Unassigned":x+" — "+names[f][C.domains[f].indexOf(x)]);
 selectOptions($("fcat"),["core","supporting","background","__unassigned"],"All",x=>x==="__unassigned"?"Unassigned":x);
 selectOptions($("fe"),["metadata","abstract","fulltext_reviewed","evidence_verified","__unassigned"],"All",x=>x==="__unassigned"?"Unassigned":x);
 selectOptions($("ft"),[...C.publications,"__unassigned"],"All",x=>x==="__unassigned"?"Unassigned":x);
 const filters=["query","fk","fc","fp","pm","fy","fcat","fe","ft","fpub","sort"];
 function filtered(){const q=$("query").value.toLowerCase().trim();return C.sortPublications(rows.filter(r=>{
  if(!PublicationTags.matchesScope(r,$("fpub").value))return false;
  if(q&&!["title","author","bib_key","doi","concepts","journal","booktitle","year","publisher","notes","abstract"].some(k=>r[k].toLowerCase().includes(q)))return false;
  for(const [field,id] of [["k","fk"],["c","fc"],["p","fp"]]){const v=$(id).value;let a=C.labels(r[field]);if(field==="p"&&$("pm").value==="primary")a=a.slice(0,1);if(v&&(v==="__unassigned"?a.length>0:!a.includes(v)))return false;}
  for(const [field,id] of [["year","fy"],["category","fcat"],["evidence","fe"],["publication_type","ft"]]){const v=$(id).value;if(v&&(v==="__unassigned"?!!r[field]:r[field]!==v))return false;}
  return true;
 }),$("sort").value);}
 function syncSortHeaders(){
  const [field,dir]=C.sortModes[$("sort").value]||C.sortModes.new;
  document.querySelectorAll("#listPanel [data-sort-field]").forEach(b=>{
   const selected=b.dataset.sortField===field,th=b.closest("th");
   if(selected)th.setAttribute("aria-sort",dir===1?"ascending":"descending");else th.removeAttribute("aria-sort");
   b.querySelector(".sort-indicator").textContent=selected?(dir===1?"↑":"↓"):"↕";
   b.classList.toggle("sort-active",selected);
   b.title="Sort "+b.dataset.sortField+(selected&&dir===1?" descending":" ascending");
  });
 }
 document.querySelectorAll("#listPanel [data-sort-field]").forEach(b=>b.onclick=()=>{
  const field=b.dataset.sortField,[current,dir]=C.sortModes[$("sort").value]||C.sortModes.new;
  const direction=current===field?-dir:(field==="year"?-1:1);
  $("sort").value=Object.keys(C.sortModes).find(k=>C.sortModes[k][0]===field&&C.sortModes[k][1]===direction);
  render();
 });
 function summary(f){const all=C.uniqueRows(rows),filtered=C.uniqueRows(f);$("summary").replaceChildren();for(const [name,n] of [["Records in corpus",all.length],["Filtered records",filtered.length],["Primary direct prior art",filtered.filter(r=>C.labels(r.p)[0]==="P1").length],["Unclassified K/C/P",filtered.filter(r=>!r.k&&!r.c&&!r.p).length],["Core",filtered.filter(r=>r.category==="core").length],["Full-text / verified",filtered.filter(r=>["fulltext_reviewed","evidence_verified"].includes(r.evidence)).length]]){const box=el("div",undefined,"metric");box.append(el("strong",String(n)),el("span",name));$("summary").append(box);}}
 function safeLink(r){try{const url=new URL(r.doi?"https://doi.org/"+C.doi(r.doi):r.url);return ["http:","https:"].includes(url.protocol)?url.href:null;}catch{return null;}}
 function button(label,fn){const b=el("button",label);b.type="button";b.addEventListener("click",fn);return b;}
 function list(f){syncSortHeaders();$("count").textContent="("+f.length+")";const body=$("records");body.replaceChildren();if(!f.length){const tr=el("tr"),td=el("td",loaded?"No matching publications.":"Open a CSV or add a publication to start.");td.colSpan=8;tr.append(td);body.append(tr);return;}
 for(const r of f){const tr=el("tr"),t=el("td"),title=button(r.title||"(Untitled)",()=>viewPaper(r,f));title.className="paper-title-link";t.append(title);const summary=C.noteSummary(r.notes);t.append(el("small",summary||"No summary recorded.",summary?"publication-summary":"publication-summary missing"));tr.append(t);for(const k of ["year","k","c","p","category"])tr.append(el("td",r[k]||"—"));const tagCell=el("td"),definitions=new Map(PublicationTags.snapshot().entries.map(x=>[x.id,x]));
 const ids=PublicationTags.ids(r.publication_tags);
 if(!ids.length)tagCell.textContent="—";
 for(const id of ids){const definition=definitions.get(id),chip=el("span",id,"publication-list-tag");chip.title=definition?definition.name:id+" (unconfigured)";if(definition)chip.style.borderLeftColor=definition.color;else chip.classList.add("unconfigured");tagCell.append(chip);}
 tr.append(tagCell);const actions=el("td");actions.append(button("View",()=>viewPaper(r,f)),button("Remove",()=>{if(operationBusy||!rows.includes(r))return;if(confirm("Remove "+r.bib_key+"? References using this key may break.")){commitRows(rows.filter(x=>x!==r));render();}}));tr.append(actions);body.append(tr);}}
 function legacyAnalytics(f){const host=$("charts");host.replaceChildren();const primary=$("pm").value==="primary",works=C.uniqueRows(f);for(const [field,label] of [["year","Year"],["venue","Venue"],["publication_type","Publication type"],["k","Scientific content (K)"],["c","Contribution (C)"],["p",primary?"Primary role (P)":"Any role (P)"],["category","Reading priority"],["evidence","Evidence"],["concepts","Scientific concepts"]]){const box=el("section",undefined,"chart");box.dataset.dimension=field;box.append(el("h3",label));let data;if(field==="concepts"){const m=new Map();for(const r of works){const vals=r.concepts.split(";").map(x=>x.trim()).filter(Boolean);for(const v of new Set(vals.length?vals:["Unassigned"]))m.set(v,(m.get(v)||0)+1);}data=[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}else data=C.stats(works,field,primary);
 if(!data.length)box.append(el("p","No data"));for(const [v,n] of data){const bar=el("div",undefined,"bar"),track=el("div",undefined,"track"),fill=el("div",undefined,"fill");fill.style.width=(100*n/Math.max(1,works.length))+"%";track.append(fill);bar.append(el("span",v),track,el("span",String(n)));box.append(bar);}host.append(box);}
 }

 function refreshPublicationScope(){
  const node=$("fpub"),previous=node.value,groups=PublicationTags.scopes(rows);
  // Retain a selected scope even if the last matching record was removed.
  if(previous&&!groups.some(g=>g.value===previous))groups.push({value:previous,label:previous.startsWith("tag:")?previous.slice(4)+" (unconfigured)":previous,count:0});
  const lookup=new Map(groups.map(g=>[g.value,g]));
  selectOptions(node,groups.map(g=>g.value),null,v=>lookup.get(v).label+" ("+lookup.get(v).count+")");
  const config=PublicationTags.snapshot();
  $("publicationScopeNote").textContent=config.state==="error"?"Publication configuration unavailable; recorded IDs remain filterable.":config.state==="loading"?"Loading publication groups…":"Tag counts refer to the full catalogue; filters combine with AND.";
 }
 function render(){refreshPublicationScope();selectOptions($("fy"),[...new Set(rows.map(x=>x.year).filter(Boolean))].sort().reverse().concat("__unassigned"),"All",x=>x==="__unassigned"?"Unassigned":x);const f=filtered();$("filteredExportCount").textContent="Export filtered results ("+f.length+" papers)";$("exportListBib").textContent="Export filtered BibTeX ("+f.length+")";summary(f);$("summary").hidden=pageMode!=="list"||!$("analyticsPanel").hidden;if(!$("listPanel").hidden)list(f);if(!$("analyticsPanel").hidden)AnalyticsUI.render(f,$("pm").value==="primary",legacyAnalytics);else AnalyticsUI.dispose();status();}
 function commitRows(next,expected=revision){
  state.requireRevision(expected);
  // An explicitly accepted first Add/DOI/BibTeX record creates the working catalogue.
  if(!loaded)syncState(state.replace([],{kind:"new",name:"New in-memory catalogue"},expected));
  return syncState(state.commit(next,revision));
 }
 for(const id of filters)$(id).addEventListener(id==="query"?"input":"change",render);
 $("reset").onclick=()=>{for(const id of filters)$(id).value=id==="pm"?"any":id==="sort"?"new":"";render();};
 for(const [id,listMode] of [["listTab",true],["analyticsTab",false]])$(id).onclick=()=>{$("listPanel").hidden=!listMode;$("analyticsPanel").hidden=listMode;$("listTab").setAttribute("aria-pressed",String(listMode));$("analyticsTab").setAttribute("aria-pressed",String(!listMode));render();};
 function openData(parsed,descriptor,expected){
  state.requireRevision(expected);
  if(pageMode==="edit")throw Error("Finish active form edits before opening CSV.");
  if(pageMode==="view"&&workspace?.pending().length&&!confirm("Discard unsaved workspace drafts?"))return false;
  if(dirty&&!confirm("Discard unsaved changes and "+(descriptor.kind==="new"?"create a new catalogue?":"open another CSV?")))return false;
  const bad=parsed.flatMap((r,i)=>C.check(r,parsed.filter((_,j)=>j!==i)).errors.map(e=>r.bib_key+": "+e));
  syncState(state.replace(parsed,descriptor,expected));
  // Only invalidate other operation contexts after a successful replacement.
  csvInputToken++;bibInputToken++;lookupToken++;abstractToken++;csvPreviewState=null;
  editing=null;editCallback=null;editingConflicts=[];publicationTagEditor=null;
  pending=[];returnToImport=false;currentPaper=null;paperQueue=[];workspace=null;
  for(const id of ["csvPreviewDialog","csvPasteDialog","importDialog","pasteDialog","doiDialog"])if($(id).open)$(id).close();
  displayPage("list");
  say(bad.length?"Loaded "+rows.length+" records with validation errors. Correct before exporting.\n"+bad.slice(0,10).join("\n"):descriptor.kind==="new"?"Created empty catalogue. Export all CSV to keep accepted changes.":"Loaded "+rows.length+" records.",bad.length?"notice":"ok");
  return true;
 }
 $("open").onclick=()=>{if(!operationBusy)$("csvFile").click();};
 $("csvFile").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  if(pageMode==="edit"){say("Finish active form edits before opening CSV.","error");return;}
  const token=++openToken,start=revision;operationBusy=true;sessionControls();
  try{
   const text=await f.text();
   if(token!==openToken)return;
   state.requireRevision(start);
   openData(C.parseCSV(text),{kind:"csv",name:f.name},start);
  }catch(err){if(token===openToken)say(err.message,"error");}
  finally{if(token===openToken){operationBusy=false;sessionControls();}}
 };
 $("newCatalogue").onclick=()=>{if(operationBusy)return;try{openData([],{kind:"new",name:"New in-memory catalogue"},revision);}catch(err){say(err.message,"error");}};
 function exportFiltered(format){
  if(operationBusy||pageMode!=="list")return;
  try{
   const selected=$("fpub"),settings={scope:{value:selected.value,label:selected.selectedOptions[0]?.textContent||"All publications"},filters:Object.fromEntries(filters.map(id=>[id,$(id).value])),source:sourceName};
   const report=C.publicationExport(filtered(),settings);
   if(report.warnings.length&&!confirm("Export "+report.count+" filtered records with "+report.warnings.length+" validation warnings?\n\n"+report.warnings.slice(0,8).join("\n")+(report.warnings.length>8?"\n…":"")))return;
   const content=format==="bib"?C.exportBib(report.records):format==="csv"?C.csv(report.records):JSON.stringify({...report,generated_at:new Date().toISOString()},null,2)+"\n";
   const scope=selected.value.startsWith("tag:")?selected.value.slice(4):selected.value||"all";
   const name="publication-"+scope.replace(/[^A-Za-z0-9_-]/g,"-")+"-filtered."+format;
   const url=URL.createObjectURL(new Blob([content],{type:format==="json"?"application/json":format==="csv"?"text/csv;charset=utf-8":"text/plain;charset=utf-8"})),link=el("a");link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   say("Export requested: "+report.count+" filtered records ("+name+"). Source catalogue unchanged.");
  }catch(e){say("Cannot export filtered publications:\n"+e.message,"error");}
 }
 for(const format of ["bib","csv","json"])$("exportFiltered-"+format).onclick=()=>exportFiltered(format);
 $("exportListBib").onclick=()=>exportFiltered("bib");
 $("export").onclick=()=>{if(!loaded||operationBusy||pageMode==="edit")return;const exportedRevision=revision;const errors=rows.flatMap(r=>C.check(r,rows.filter(x=>x!==r)).errors.map(e=>r.bib_key+": "+e));if(errors.length){say("Cannot export:\n"+errors.slice(0,20).join("\n"),"error");return;}if(workspace?.pending().length&&!confirm("Export accepted records only? Unapplied workspace drafts are excluded."))return;if(!rows.length&&!confirm("Export a header-only CSV? Do not use it to replace the existing bibliography."))return;const url=URL.createObjectURL(new Blob([C.csv(rows)],{type:"text/csv;charset=utf-8"})),a=el("a");a.href=url;a.download="literature-catalogue.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);syncState(state.markExportRequested(exportedRevision));status();say("CSV download requested for accepted records. Verify the downloaded file; no repository or disk write is confirmed.");};

 function sessionControls(){
  for(const id of ["open","newCatalogue","add","lookup","bib","pasteBib","importCsv","pasteCsv"])$(id).disabled=operationBusy||pageMode==="edit"||(pageMode==="view"&&!!workspace?.pending().length);
  for(const id of ["importCsv","pasteCsv"])$(id).disabled=!canImportCsv();
  $("export").disabled=!loaded||operationBusy||pageMode==="edit";
  const exportDisabled=operationBusy||pageMode!=="list"||!filtered().length;
  for(const format of ["bib","csv","json"])$("exportFiltered-"+format).disabled=exportDisabled;
  $("exportListBib").disabled=exportDisabled;
  if(pageMode==="view"&&workspace)workspace.setBusy(operationBusy);
 }
 function guardWorkspace(){if(operationBusy){say("Wait for the current catalogue operation to finish.","notice");return false;}return !workspace||!workspace.pending().length||confirm("Discard unsaved workspace drafts ("+workspace.pending().join(", ")+")?");}
 function displayPage(mode){
  if(mode!=="view")workspace=null;
  if(mode!=="edit")abstractToken++;
  pageMode=mode;
  if(mode!=="list")AnalyticsUI.dispose();
  for(const id of ["summary","filters","listPanel","analyticsPanel"])$(id).hidden=mode!=="list";
  document.querySelector("main > nav").hidden=mode!=="list";
  $("paperPanel").hidden=mode==="list";
  $("paperView").hidden=mode!=="view";$("editForm").hidden=mode!=="edit";
  if(mode==="list"){$("listPanel").hidden=$("analyticsTab").getAttribute("aria-pressed")==="true";$("analyticsPanel").hidden=!$("listPanel").hidden;render();}
  sessionControls();window.scrollTo(0,0);
 }
 function section(title,content){const box=el("section",undefined,"paper-section");box.append(el("h3",title),content);return box;}
 function paperText(value,placeholder){return el("p",value||placeholder,value?"reading-text":"reading-text missing");}
 function infoList(r,keys){const dl=el("dl",undefined,"metadata-list");for(const k of keys){if(!r[k])continue;dl.append(el("dt",fieldLabel(k)),el("dd",r[k]));}return dl;}
 function viewPaper(r,queue=paperQueue){
  if(operationBusy||!rows.includes(r))return;
  if(pageMode==="view"&&!guardWorkspace())return;
  workspace=null;
  currentPaper=r;paperQueue=queue.length?queue.filter(x=>rows.includes(x)):[r];if(!paperQueue.includes(r))paperQueue.push(r);
  const i=paperQueue.indexOf(r);$("paperPosition").textContent=(i+1)+" / "+paperQueue.length;$("prevPaper").disabled=i===0;$("nextPaper").disabled=i===paperQueue.length-1;
  const host=$("paperView");host.replaceChildren();
  const top=el("div",undefined,"paper-heading"),meta=el("div",[r.publication_type||r.entry_type,r.year,r.journal||r.booktitle||r.publisher].filter(Boolean).join(" · "),"paper-eyebrow");
  const actions=el("div",undefined,"paper-actions"),editBtn=button("Edit paper",()=>edit(r,r));editBtn.className="primary";actions.append(editBtn);const link=safeLink(r);if(link){const a=el("a","Open publisher / DOI ↗","source-link");a.href=link;a.target="_blank";a.rel="noopener noreferrer";actions.append(a);}
  const pdfLink=el("a","Open full PDF ↗","source-link fulltext-open"),pdfEdit=button("Edit link",()=>{fulltextPanel.hidden=!fulltextPanel.hidden;pdfEdit.setAttribute("aria-expanded",String(!fulltextPanel.hidden));if(!fulltextPanel.hidden)workspace.focus("fulltext_url");});
  pdfLink.target="_blank";pdfLink.rel="noopener noreferrer";pdfEdit.className="fulltext-edit";pdfEdit.setAttribute("aria-label","Edit full-text URL");pdfEdit.setAttribute("aria-expanded","false");pdfEdit.setAttribute("aria-controls","fulltext-panel");
  const refreshPdf=()=>{const v=r.fulltext_url||"",valid=!!v&&C.validFulltextURL(v);if(valid){pdfLink.href=v;pdfLink.removeAttribute("aria-disabled");pdfLink.removeAttribute("tabindex");pdfLink.title="Open saved full-text URL";}else{pdfLink.removeAttribute("href");pdfLink.setAttribute("aria-disabled","true");pdfLink.tabIndex=-1;pdfLink.title=v?"Invalid full-text URL":"No full-text URL recorded";}};
  refreshPdf();actions.append(pdfLink,pdfEdit);
  const fulltextPanel=el("div",undefined,"fulltext-panel");fulltextPanel.id="fulltext-panel";fulltextPanel.hidden=true;
  top.append(meta,el("h1",r.title||"(Untitled)"),el("p",r.author||"Authors not recorded","paper-authors"),actions,fulltextPanel);host.append(top);
  const layout=el("div",undefined,"reading-layout"),main=el("div"),side=el("aside");
  const abstractPanel=section("Abstract",paperText(r.abstract,"No abstract recorded. Retrieve it by DOI or enter it manually."));const abstractActions=el("div",undefined,"paper-actions");const getAbstract=button("Retrieve abstract",()=>{if(edit(r,r)!==false)retrieveForEditor();});getAbstract.disabled=!C.doi(r.doi);abstractActions.append(getAbstract);abstractPanel.append(abstractActions);const sourceNode=el("p",undefined,"paper-eyebrow");const updateSource=()=>{const source=r.basis.split("\n").find(x=>x.startsWith("Abstract source: "));sourceNode.textContent=source||"";sourceNode.hidden=!source;};updateSource();abstractPanel.append(sourceNode);
  workspace=PaperWorkspace.mount(r,async(field,value,expected)=>{
   if(operationBusy)return {error:"Another catalogue operation is in progress."};
   if(pageMode!=="view"||currentPaper!==r||!rows.includes(r)||r[field]!==expected)return {error:"Record changed; reopen it before applying."};
   const next={...r,[field]:value},errors=C.check(next,rows.filter(x=>x!==r)).errors;
   if(errors.length)return {error:errors.join("; ")};
   const previous=r,index=rows.indexOf(previous);commitRows(rows.map(x=>x===previous?next:x));r=rows[index];currentPaper=r;paperQueue=paperQueue.map(x=>x===previous?r:x);status();updateSource();refreshPdf();say("Applied to session — export CSV to keep changes");return {message:"Applied to session — export CSV to keep changes"};
  },()=>{sessionControls();pdfEdit.disabled=operationBusy;});
  fulltextPanel.append(workspace.sections.fulltext_url);
  main.append(abstractPanel,workspace.sections.notes,workspace.sections.concepts,workspace.sections.basis);
  const tags=el("div",undefined,"paper-tags");for(const k of ["k","c","p"]){tags.append(el("h4",({k:"Scientific content",c:"Contribution",p:"Research role"})[k]));const values=C.labels(r[k]);if(!values.length)tags.append(el("p","Not assigned","missing"));values.forEach((v,j)=>{const label=names[k][C.domains[k].indexOf(v)]||v;tags.append(el("div",v+" · "+label+(k==="p"&&j===0?" (primary)":""),"classification-tag"));});}
  side.append(section("Classification",tags),workspace.sections.publication_tags,section("Reading status",(()=>{const content=el("div");content.append(workspace.sections.category,infoList(r,["evidence"]));return content;})()),section("Citation details",infoList(r,["bib_key","doi","url","entry_type","publication_type","year","journal","booktitle","volume","number","pages","publisher","institution","organization","editor","edition","series","month","type","howpublished","eprint","archiveprefix","note","extra_bib_fields"])));
  layout.append(main,side);host.append(layout);displayPage("view");
 }
 $("prevPaper").onclick=()=>{const i=paperQueue.indexOf(currentPaper);if(i>0)viewPaper(paperQueue[i-1]);};
 $("nextPaper").onclick=()=>{const i=paperQueue.indexOf(currentPaper);if(i+1<paperQueue.length)viewPaper(paperQueue[i+1]);};
 function closeEditor(){const old=editing;const reopen=returnToImport;returnToImport=false;if(old&&rows.includes(old))viewPaper(old);else displayPage("list");if(reopen)$("importDialog").showModal();}
 $("backToList").onclick=()=>{if(pageMode==="edit"&&!confirm("Discard unsaved form changes?"))return;if(pageMode==="edit"){closeEditor();return;}if(!guardWorkspace())return;displayPage("list");};

 function fieldLabel(k){return ({bib_key:"BibTeX key",entry_type:"BibTeX entry type",publication_type:"Publication type",extra_bib_fields:"Extra BibTeX fields (JSON)",note:"Citation note",notes:"Research notes",basis:"Evidence basis",publication_tags:"Publication tags",fulltext_url:"Full-text URL",category:"Reading priority",evidence:"Evidence level"})[k]||k;}
 const big=new Set(["title","author","abstract","notes","note","concepts","basis","extra_bib_fields","url"]);
 function edit(record,original=null,after=null,notice="",conflicts=[]){if(operationBusy||(original&&!rows.includes(original)))return false;if(pageMode==="view"&&!guardWorkspace())return false;publicationTagEditor=null;abstractToken++;editing=original;editCallback=after;editingConflicts=conflicts;$("editTitle").textContent=original?"Edit "+original.bib_key:"Add publication";$("editErrors").textContent=notice;$("editErrors").className=notice?"notice":"";const host=$("editFields");host.replaceChildren();returnToImport=$("importDialog").open;if(returnToImport)$("importDialog").close();
 const groups=[["Publication",["title","author","abstract","year","journal","booktitle","doi","url","fulltext_url"]],["Scientific analysis",["k","c","p","concepts","publication_tags","category","evidence","basis","notes"]],["Citation metadata",C.fields.filter(k=>!["title","author","abstract","year","journal","booktitle","doi","url","fulltext_url","k","c","p","concepts","publication_tags","category","evidence","basis","notes"].includes(k))]];
 for(const [heading,keys] of groups){const group=el("section",undefined,"edit-section"),grid=el("div",undefined,"editor-grid");group.append(el("h3",heading),grid);host.append(group);for(const k of keys){const l=el("label",fieldLabel(k),big.has(k)||C.domains[k]?"wide":"");let n;
 if(k==="publication_tags"){publicationTagEditor=PublicationTags.selector(record[k],"edit-publication_tags");l.classList.add("wide");l.append(publicationTagEditor.root);grid.append(l);continue;}
 if(C.domains[k]){
  const selected=C.labels(record[k]),group=el("fieldset",undefined,k==="p"?"wide role-editor":"wide classification-editor");
  group.append(el("legend",k==="p"?"P — Research Role":fieldLabel(k)));
  const area=el("div",undefined,k==="p"?"role-secondary-options":"choices");
  let primary=null,preview=null;
  if(k==="p"){
   const label=el("label","Primary role");label.htmlFor="edit-p-primary";
   primary=el("select");primary.id="edit-p-primary";primary.setAttribute("aria-describedby","edit-p-preview");
   selectOptions(primary,C.domains.p,"No primary role",x=>x+" — "+names.p[C.domains.p.indexOf(x)]);
   primary.value=selected[0]||"";
   group.append(label,primary,el("h4","Secondary roles","role-secondary-title"));
  }
  const boxes=[];
  for(const [i,v] of C.domains[k].entries()){
   const lab=el("label",undefined,k==="p"?"role-option":undefined),cb=el("input");cb.type="checkbox";cb.id="edit-"+k+"-"+v;cb.value=v;
   lab.htmlFor=cb.id;cb.checked=k==="p"?selected.slice(1).includes(v):selected.includes(v);
   lab.append(cb,el("span",v+" — "+names[k][i]));area.append(lab);boxes.push({cb,lab,v});
  }
  group.append(area);
  if(primary){
   preview=el("p","","role-preview");preview.id="edit-p-preview";preview.setAttribute("aria-live","polite");group.append(preview);
   const sync=()=>{
    for(const {cb,lab,v} of boxes){
     const same=v===primary.value;
     if(same||!primary.value)cb.checked=false;
     cb.disabled=same||!primary.value;lab.hidden=same;
    }
    preview.textContent="Stored P value: "+([primary.value,...boxes.filter(x=>x.cb.checked).map(x=>x.v)].filter(Boolean).join(";")||"Unassigned");
   };
   primary.addEventListener("change",sync);for(const {cb} of boxes)cb.addEventListener("change",sync);sync();
  }
  grid.append(group);continue;
 }
 const opts=({entry_type:C.types,publication_type:C.publications,category:["core","supporting","background"],evidence:["metadata","abstract","fulltext_reviewed","evidence_verified"]})[k];
 if(opts){n=el("select");selectOptions(n,opts,"Not specified");}else{n=el(big.has(k)?"textarea":"input");if(big.has(k))n.rows=k==="abstract"?10:k==="notes"?8:k==="basis"?3:2;}
 n.id="edit-"+k;if(k==="fulltext_url"){n.type="url";n.placeholder="https://…";}n.value=record[k]||"";if(k==="bib_key"&&original)n.readOnly=true;l.append(n);if(k==="abstract"){const actions=el("div",undefined,"paper-actions"),b=button("Retrieve abstract",retrieveForEditor);b.id="retrieveAbstract";const message=el("span","","paper-eyebrow");message.id="abstractStatus";message.setAttribute("role","status");actions.append(b,message);l.append(actions);}grid.append(l);}}
 $("paperPosition").textContent="Editing";$("prevPaper").disabled=true;$("nextPaper").disabled=true;displayPage("edit");}
 $("add").onclick=()=>{const r=C.blank();r.entry_type="article";edit(r);};
 $("cancelEdit").onclick=$("cancelEditBottom").onclick=()=>{if(confirm("Discard unsaved form changes?"))closeEditor();};
 $("editForm").onsubmit=e=>{e.preventDefault();const r=C.blank();for(const k of C.fields){if(C.domains[k]){const chosen=C.domains[k].filter(v=>$("edit-"+k+"-"+v).checked);if(k==="p"){const p=$("edit-p-primary").value;if(!p&&chosen.length){$("editErrors").textContent="Choose a primary role before secondary roles.";$("editErrors").className="error";return;}r.p=[p,...chosen.filter(v=>v!==p)].filter(Boolean).join(";");}else r[k]=chosen.join(";");}else r[k]=$("edit-"+k).value;}
 const v=C.check(r,rows.filter(x=>x!==editing));if(v.errors.length){$("editErrors").textContent=v.errors.join("\n");$("editErrors").className="error";return;}if(v.warnings.length&&!confirm(v.warnings.join("\n")+"\n\nApply after review?"))return;if(editingConflicts.length&&!confirm("Conflicting citation values retained from the existing record: "+editingConflicts.join(", ")+". Confirm the merge after comparing the incoming source?"))return;
 if(operationBusy||(editing&&!rows.includes(editing))){$("editErrors").textContent="Catalogue changed; reopen the editor.";return;}const old=editing,index=old?rows.indexOf(old):rows.length;commitRows(old?rows.map(x=>x===old?r:x):[...rows,r]);const accepted=rows[index];if(old)paperQueue=paperQueue.map(x=>x===old?accepted:x);const callback=editCallback,reopen=returnToImport;returnToImport=false;render();viewPaper(accepted);say("Record applied to session — export CSV to keep changes.");if(callback)callback();if(reopen)$("importDialog").showModal();};

 async function retrieveForEditor(){
  const field=$("edit-abstract"),doiField=$("edit-doi"),basis=$("edit-basis"),statusNode=$("abstractStatus"),trigger=$("retrieveAbstract");
  if(!field||!doiField||!basis||!statusNode||!trigger||pageMode!=="edit")return;
  const d=C.doi(doiField.value),before=field.value;
  if(!/^10\.\d{4,9}\/\S+$/.test(d)){statusNode.textContent="Enter a valid DOI first.";return;}
  const token=++abstractToken;trigger.disabled=true;statusNode.textContent="Searching sources…";
  try{
   const result=await C.retrieveAbstract(d,lookupJSON,{onProgress:name=>{if(token===abstractToken)statusNode.textContent="Searching "+name+"…";}});
   if(token!==abstractToken||pageMode!=="edit")return;
   if(C.doi(doiField.value)!==d||field.value!==before){statusNode.textContent="DOI or abstract changed during retrieval; result not applied.";return;}
   if(!result.abstract){statusNode.textContent="No abstract retrieved. "+result.attempts.map(x=>x.provider+": "+x.status).join("; ");return;}
   if(before.trim()&&before!==result.abstract&&!confirm("Replace the existing abstract with the abstract retrieved from "+result.provider+"?")){statusNode.textContent="Existing abstract retained.";return;}
   field.value=result.abstract;basis.value=C.withAbstractSource(basis.value,result.provider);
   statusNode.textContent="Retrieved from "+result.provider+". Review and apply record.";
  }catch(error){if(token===abstractToken)statusNode.textContent=error.message;}
  finally{if(token===abstractToken)trigger.disabled=false;}
 }

 $("lookup").onclick=()=>{$("doiInput").value="";$("doiStatus").textContent="";$("doiSubmit").disabled=false;$("doiDialog").showModal();};$("cancelDoi").onclick=()=>$("doiDialog").close();$("doiDialog").addEventListener("close",()=>{lookupToken++;$("doiSubmit").disabled=false;});
 async function lookupJSON(url){const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error("HTTP "+response.status);return response.json();}
 $("doiForm").onsubmit=async e=>{e.preventDefault();const d=C.doi($("doiInput").value),existing=rows.find(x=>C.doi(x.doi)===d);if(!/^10\.\d{4,9}\/\S+$/.test(d)){$("doiStatus").textContent="Invalid DOI syntax";return;}if(existing){$("doiDialog").close();edit(existing,existing);say("DOI already exists; opened existing record.","notice");return;}
 const token=++lookupToken;$("doiSubmit").disabled=true;$("doiStatus").textContent="Looking up DOI…";try{const {record,provider,abstractProvider,attempts}=await C.lookupDOI(d,lookupJSON,{onProgress:name=>{if(token===lookupToken)$("doiStatus").textContent="Searching "+name+"…";}});if(token!==lookupToken)return;let candidate=record.bib_key,n=2;while(rows.some(x=>x.bib_key.toLowerCase()===candidate.toLowerCase()))candidate=record.bib_key+"_"+n++;record.bib_key=candidate;$("doiDialog").close();edit(record);say(provider+" metadata retrieved. "+(abstractProvider?"Abstract: "+abstractProvider+".":"No abstract retrieved: "+attempts.map(x=>x.provider+": "+x.status).join("; ")+".")+" Review before applying.",abstractProvider?"ok":"notice");}catch(err){if(token!==lookupToken)return;$("doiStatus").textContent="Lookup unavailable: "+err.message+". Use manual entry or .bib import.";}finally{if(token===lookupToken)$("doiSubmit").disabled=false;}};

 // CSV input is independent of Open CSV and the existing BibTeX dialogs.
 let csvInputToken=0,csvPreviewState=null;
 const CSV_IMPORT_MAX_BYTES=20*1024*1024;
 function canImportCsv(){return loaded&&!operationBusy&&pageMode!=="edit"&&!(pageMode==="view"&&workspace?.pending().length);}
 function requireCsvTarget(){if(!canImportCsv())throw Error("Open a CSV or create an empty catalogue, and finish any active edits before importing CSV.");}
 function csvChoice(plan){
  // Safe defaults: all publications skipped; only non-destructive fields preselected.
  return {line:plan.line,action:"skip",fields:plan.changes.filter(x=>!x.requiresConfirmation&&!x.evidenceUpgrade).map(x=>x.field),clearFields:[],confirmIdentity:false,confirmEvidence:false};
 }
 function csvSelectionReady(plan,choice){
  if(choice.action==="skip")return true;
  if(!["add","update"].includes(plan.action)||choice.action!==plan.action||!choice.fields.length)return false;
  if(plan.requiresIdentityConfirmation&&!choice.confirmIdentity)return false;
  if(choice.noteSections!==undefined&&(!choice.fields.includes("notes")||!choice.noteSections.length))return false;
  if(plan.changes.some(x=>x.evidenceUpgrade&&choice.fields.includes(x.field))&&!choice.confirmEvidence)return false;
  if(plan.protectedFields.some(x=>choice.fields.includes(x.field)&&!choice.clearFields.includes(x.field)))return false;
  return true;
 }
 function refreshCsvSelection(){
  if(!csvPreviewState)return;
  const {preview,choices}=csvPreviewState,selected=choices.filter(c=>c.action!=="skip");
  const ready=choices.every((c,i)=>csvSelectionReady(preview.plans[i],c));
  $("csvPreviewSummary").textContent=preview.plans.length+" records · Proposed Add "+preview.counts.add+" · Update "+preview.counts.update+" · Skip "+preview.counts.skip+" · Conflict "+preview.counts.conflict+" · Selected "+selected.length+" records / "+selected.reduce((n,c)=>n+c.fields.length,0)+" fields";
  $("applyCsvImport").disabled=!selected.length||!ready;
  $("csvApplyStatus").textContent=ready?"":"Review required identity, evidence or field selections.";
  $("csvApplyStatus").className=ready?"":"notice";
 }
 function renderCsvPreview(preview,name){
  $("csvPreviewSource").textContent="Source: "+name+" · Target: "+sourceName+" ("+rows.length+" records)";
  const host=$("csvPreviewRows");host.replaceChildren();
  for(const [index,p] of preview.plans.entries()){
   const choice=csvPreviewState.choices[index],box=el("section",undefined,"csv-preview-item"),title=el("h3",p.proposed.title||p.values.bib_key||p.values.doi||"Unidentified publication"),meta=el("p","Row "+p.line+" · "+p.action.toUpperCase()+" · "+(p.existing?.bib_key||p.proposed.bib_key||p.values.doi||"No identifier"),"csv-preview-meta");
   box.append(title,meta);
   for(const error of p.errors)box.append(el("p",error,"error"));
   for(const warning of p.warnings)box.append(el("p",warning,"notice"));
   if(!["add","update"].includes(p.action)){box.append(el("p",p.action==="conflict"?"Skipped — resolve the conflict in the source CSV or catalogue, then recreate preview.":"Skipped — no changes.","csv-preview-meta"));host.append(box);continue;}
   const actionLabel=el("label","Record action"),action=el("select");
   for(const v of ["skip",p.action]){const o=el("option",v==="skip"?"Skip":v==="add"?"Add":"Update");o.value=v;action.append(o);}
   action.value=choice.action;actionLabel.append(action);box.append(actionLabel);
   const details=el("div",undefined,"csv-diff-details");details.hidden=true;box.append(details);
   action.onchange=()=>{choice.action=action.value;details.hidden=choice.action==="skip";refreshCsvSelection();};
   function confirmation(label,prop){const l=el("label",undefined,"csv-confirm"),input=el("input");input.type="checkbox";input.checked=choice[prop];input.onchange=()=>{choice[prop]=input.checked;refreshCsvSelection();};l.append(input,el("span",label));details.append(l);}
   if(p.requiresIdentityConfirmation)confirmation("I reviewed the matching DOI / similar titles and confirm this publication identity.","confirmIdentity");
   if(p.changes.some(x=>x.evidenceUpgrade))confirmation("I confirm the evidence upgrade is supported by reviewed source material.","confirmEvidence");
   const table=el("table",undefined,"csv-diff-table"),thead=el("thead"),tr=el("tr"),tbody=el("tbody");
   for(const name of ["Apply","Field","Current value","Incoming value"])tr.append(el("th",name));thead.append(tr);table.append(thead,tbody);
   for(const [change,clear] of [...p.changes.map(x=>[x,false]),...p.protectedFields.map(x=>[x,true])]){
    const row=el("tr"),cell=el("td"),input=el("input"),field=el("td",fieldLabel(change.field));
    input.type="checkbox";input.checked=choice.fields.includes(change.field);input.setAttribute("aria-label",(clear?"Clear ":"Apply ")+change.field+" for row "+p.line);
    if(clear)field.append(el("small","Clear existing value — explicit selection"));
    else if(change.evidenceUpgrade)field.append(el("small","Evidence upgrade"));
    else if(change.requiresConfirmation)field.append(el("small","Overwrite existing value"));
    const noteParts=change.field==="notes"&&!clear&&p.existing?C.noteDiff(change.current,change.incoming):null;
    if(noteParts!==null){
     choice.fields=choice.fields.filter(f=>f!=="notes");
     if(!noteParts.length){input.disabled=true;input.checked=false;cell.append(input);row.append(cell,field,el("td","No changed incoming sections"),el("td","Existing sections preserved"));tbody.append(row);continue;}
     const panel=el("div",undefined,"notes-import-sections");field.append(el("small","Select sections below; unchecked sections remain unchanged."));
     input.disabled=true;input.checked=false;
     for(const part of noteParts){const label=el("label",undefined,"csv-confirm"),check=el("input");check.type="checkbox";label.append(check,el("span",part.name));panel.append(label,el("pre","Current:\n"+(part.current||"(empty)")+"\n\nIncoming:\n"+(part.incoming||"(empty)")));
      check.onchange=()=>{const ids=new Set(choice.noteSections||[]);if(check.checked)ids.add(part.id);else ids.delete(part.id);choice.fields=choice.fields.filter(f=>f!=="notes");if(ids.size){choice.noteSections=[...ids];choice.fields.push("notes");}else delete choice.noteSections;input.checked=ids.size>0;refreshCsvSelection();};
     }
     cell.append(input);row.append(cell,field);const combined=el("td");combined.colSpan=2;combined.append(panel);row.append(combined);tbody.append(row);continue;
    }
    input.onchange=()=>{
     choice.fields=choice.fields.filter(f=>f!==change.field);choice.clearFields=choice.clearFields.filter(f=>f!==change.field);
     if(input.checked){choice.fields.push(change.field);if(clear)choice.clearFields.push(change.field);}
     refreshCsvSelection();
    };
    cell.append(input);row.append(cell,field,el("td",change.current||"(empty)"),el("td",change.incoming||"(empty)"));tbody.append(row);
   }
   const scroll=el("div",undefined,"scroll");scroll.append(table);details.append(scroll);host.append(box);
  }
  refreshCsvSelection();
 }
 function previewCsv(text,name){
  requireCsvTarget();
  if(new Blob([text]).size>CSV_IMPORT_MAX_BYTES)throw Error("CSV import exceeds 20 MiB.");
  const preview=C.importPreview(text,rows);
  csvPreviewState={preview,name,revision,choices:preview.plans.map(csvChoice)};
  renderCsvPreview(preview,name);
  if($("csvPasteDialog").open)$("csvPasteDialog").close();
  $("csvPreviewDialog").showModal();
 }
 $("importCsv").onclick=()=>{try{requireCsvTarget();$("csvImportFile").click();}catch(err){say(err.message,"error");}};
 $("csvImportFile").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";if(!file)return;
  const token=++csvInputToken,start=revision;
  try{
   requireCsvTarget();
   if(file.size>CSV_IMPORT_MAX_BYTES)throw Error("CSV import exceeds 20 MiB.");
   const text=await file.text();
   if(token!==csvInputToken)return;
   if(revision!==start)throw Error("Catalogue changed while reading file. Select the file again.");
   previewCsv(text,file.name);
  }catch(err){if(token===csvInputToken)say("CSV import: "+err.message,"error");}
 };
 $("pasteCsv").onclick=()=>{try{requireCsvTarget();csvInputToken++;$("csvPasteStatus").textContent="";$("csvPasteDialog").showModal();$("csvPasteText").focus();}catch(err){say(err.message,"error");}};
 $("cancelCsvPaste").onclick=()=>$("csvPasteDialog").close();
 $("csvPasteForm").onsubmit=e=>{
  e.preventDefault();
  try{previewCsv($("csvPasteText").value,"Pasted CSV");$("csvPasteStatus").textContent="";}
  catch(err){$("csvPasteStatus").textContent="CSV import: "+err.message;$("csvPasteStatus").className="error";}
 };
 $("applyCsvImport").onclick=()=>{
  try{
   requireCsvTarget();
   if(!csvPreviewState||csvPreviewState.revision!==revision)throw Error("Catalogue changed; recreate import preview.");
   const {preview,choices}=csvPreviewState;
   if(!choices.some(c=>c.action!=="skip")||!choices.every((c,i)=>csvSelectionReady(preview.plans[i],c)))throw Error("Complete the import selections first.");
   const result=C.applyImport(preview,rows,choices);
   if(!result.applied.length)throw Error("No changes selected.");
   // Single in-memory transaction; no persistent writes.
   commitRows(result.rows,csvPreviewState.revision);currentPaper=null;paperQueue=[];workspace=null;
   $("csvPreviewDialog").close();displayPage("list");
   say("Applied "+result.applied.length+" CSV records in memory. Export all CSV to keep changes.","notice");
  }catch(err){$("csvApplyStatus").textContent=err.message;$("csvApplyStatus").className="error";}
 };
 $("closeCsvPreview").onclick=()=>$("csvPreviewDialog").close();
 $("csvPreviewDialog").addEventListener("close",()=>{csvPreviewState=null;$("csvPreviewRows").replaceChildren();});

 function previewBib(text){
  const parsed=C.parseBib(text);
  pending=parsed.map(r=>({r,done:false}));renderImport();
  if($("pasteDialog").open)$("pasteDialog").close();
  $("importDialog").showModal();
 }
 $("bib").onclick=()=>$("bibFile").click();$("bibFile").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;const token=++bibInputToken,start=revision;try{const text=await f.text();if(token!==bibInputToken)return;state.requireRevision(start);if(operationBusy)throw Error("Another catalogue operation is in progress.");previewBib(text);}catch(err){if(token===bibInputToken)say("BibTeX import: "+err.message,"error");}};
 $("pasteBib").onclick=()=>{$("pasteStatus").textContent="";$("pasteDialog").showModal();$("pasteText").focus();};
 $("cancelPaste").onclick=()=>$("pasteDialog").close();
 $("pasteForm").onsubmit=e=>{e.preventDefault();try{previewBib($("pasteText").value);$("pasteText").value="";}catch(err){$("pasteStatus").textContent="BibTeX parse error: "+err.message;$("pasteStatus").className="error";}};

 function renderImport(){const host=$("importRows");host.replaceChildren();let remaining=0;for(const item of pending){if(item.done)continue;remaining++;const r=item.r,m=C.matches(r,rows),similar=rows.filter(x=>!m.includes(x)&&C.similarTitle(r.title,x.title)),batchRows=pending.filter(x=>x!==item&&!x.done).map(x=>x.r),batch=C.matches(r,batchRows),batchSimilar=batchRows.some(x=>C.similarTitle(r.title,x.title));const box=el("div",undefined,"import-item");box.append(el("strong",r.title||r.bib_key),el("p",r.bib_key+" · "+(r.doi||r.url||"No identifier")));if(batch.length||batchSimilar)box.append(el("p","Duplicate candidate within import batch","notice"));if(m.length)box.append(el("p","Existing DOI or key match: "+m.map(x=>x.bib_key).join(", "),"notice"));if(similar.length)box.append(el("p","Similar-title candidate; review before merging: "+similar.map(x=>x.bib_key).join(", "),"notice"));
 const finish=()=>{item.done=true;renderImport();},reviewSeparate=()=>{const separateRecord={...r},base=r.bib_key;let n=2;while(rows.some(x=>x.bib_key.toLowerCase()===separateRecord.bib_key.toLowerCase()))separateRecord.bib_key=base+"_"+n++;edit(separateRecord,null,finish);};if(m.length+similar.length===0)box.append(button("Review & add",()=>edit(r,null,finish)));else if(m.length+similar.length===1){const old=m[0]||similar[0],doiConflict=C.doi(old.doi)&&C.doi(r.doi)&&C.doi(old.doi)!==C.doi(r.doi);if(doiConflict){box.append(button("Review as separate publication",reviewSeparate));box.append(el("p","DOIs differ. Keep both records to preserve publication versions.","notice"));}else box.append(button("Review merge",()=>{const {record:merged,conflicts}=C.mergeRecords(old,r);const notice="Existing citation values are retained; missing values are filled. Review the incoming source and confirm any conflicts.";edit(merged,old,finish,notice,conflicts);}));}else box.append(el("p","Multiple DOI, key or similar-title candidates. Resolve manually.","error"));
 box.append(button("Skip",finish));host.append(box);}
 if(!remaining)host.append(el("p","All records reviewed."));}
 $("closeImport").onclick=()=>{if(pending.some(x=>!x.done)&&!confirm("Skip all remaining import records?"))return;$("importDialog").close();pending=[];};
 $("importDialog").addEventListener("cancel",e=>{if(pending.some(x=>!x.done)&&!confirm("Skip remaining records?"))e.preventDefault();});
 window.addEventListener("beforeunload",e=>{if(operationBusy||dirty||pageMode==="edit"||workspace?.pending().length){e.preventDefault();e.returnValue="";}});
 AnalyticsUI.init((paper,queue)=>viewPaper(paper,queue));
 render();
 PublicationTags.load().then(()=>{if(pageMode==="edit"&&publicationTagEditor)publicationTagEditor.refresh();if(pageMode==="view")workspace?.refreshTags();if(pageMode==="list")render();});
})();
