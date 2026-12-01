"use strict";
const Catalogue = (function catalogueCore(){
"use strict";
const fields="bib_key entry_type publication_type author title year journal booktitle doi url volume number pages publisher institution organization editor edition series month type howpublished eprint archiveprefix note extra_bib_fields k c p concepts category notes evidence basis abstract publication_tags fulltext_url".split(" ");
const scientific="publication_type k c p concepts category notes evidence basis publication_tags fulltext_url".split(" ");
const types="article book booklet conference inbook incollection inproceedings manual mastersthesis misc phdthesis proceedings techreport unpublished".split(" ");
const publications="journal conference survey standard specification book preprint technical_report patent workshop_material tool_documentation glossary thesis other".split(" ");
const domains={k:Array.from({length:12},(_,i)=>`K${String(i+1).padStart(2,"0")}`),c:Array.from({length:6},(_,i)=>`C0${i+1}`),p:Array.from({length:5},(_,i)=>`P${i+1}`)};
const labels=v=>v?v.split(";"):[];
const blank=()=>Object.fromEntries(fields.map(k=>[k,""]));
const doi=v=>String(v||"").trim().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,"").trim().toLowerCase();
const title=v=>String(v||"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
function parseCSVCells(source){
 const s=source.replace(/^\uFEFF/,"");let rows=[],row=[],v="",quoted=false,closed=false;
 const cell=()=>{row.push(v);v="";closed=false;};
 const line=()=>{cell();rows.push(row);row=[];};
 for(let i=0;i<s.length;i++){let ch=s[i];if(quoted){if(ch==='"'){if(s[i+1]==='"'){v+='"';i++;}else{quoted=false;closed=true;}}else v+=ch;continue;}
 if(ch===","){cell();continue;}if(ch==="\n"||ch==="\r"){if(ch==="\r"&&s[i+1]==="\n")i++;line();continue;}
 if(closed)throw Error("Unexpected text after closing CSV quote");
 if(ch==='"'){if(v)throw Error("Unexpected CSV quote");quoted=true;}else v+=ch;}
 if(quoted)throw Error("Unclosed CSV quote");if(v||row.length||closed)line();
 return rows;
}
function parseCSV(source){
 const rows=parseCSVCells(source);
 const header=rows.shift(),v36=fields.filter(k=>k!=="fulltext_url"),v35=v36.filter(k=>k!=="publication_tags"),legacy=v35.filter(k=>k!=="abstract");
 if(!header||![fields,v36,v35,legacy].some(h=>JSON.stringify(h)===JSON.stringify(header)))throw Error("CSV header differs from canonical schema");
 return rows.map((a,i)=>{if(a.length!==header.length)throw Error(`CSV row ${i+2}: expected ${header.length} fields`);const r=blank();header.forEach((k,j)=>r[k]=a[j]);if(header.length===legacy.length&&r.extra_bib_fields){const extras=JSON.parse(r.extra_bib_fields);if(extras&&typeof extras==="object"&&!Array.isArray(extras)){const keys=Object.keys(extras).filter(k=>k.toLowerCase()==="abstract");if(keys.length>1)throw Error("Conflicting abstract fields");if(keys.length){if(typeof extras[keys[0]]!=="string")throw Error("Invalid abstract");r.abstract=extras[keys[0]];delete extras[keys[0]];r.extra_bib_fields=Object.keys(extras).length?JSON.stringify(extras):"";}}}return r;});
}
function csv(rows){const esc=x=>`"${String(x??"").replace(/"/g,'""')}"`;return fields.join(",")+"\n"+rows.map(r=>fields.map(k=>esc(r[k])).join(",")).join("\n")+(rows.length?"\n":"");}
function matches(r,rows){return rows.filter(x=>x.bib_key.toLowerCase()===r.bib_key.toLowerCase()||(doi(r.doi)&&doi(r.doi)===doi(x.doi)));}
function similar(a,b){a=Array.from(title(a));b=Array.from(title(b));if(!a.length||!b.length)return false;if(a.join("")===b.join(""))return true;if(Math.min(a.length,b.length)<20)return false;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,p[j]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=n;}return 1-p[b.length]/Math.max(a.length,b.length)>=.93;}
function mergeRecords(existing,incoming){const record={...existing},conflicts=[];for(const k of fields){if(k==="bib_key"||scientific.includes(k)||k==="extra_bib_fields")continue;if(!record[k]&&incoming[k])record[k]=incoming[k];else if(record[k]&&incoming[k]&&record[k]!==incoming[k])conflicts.push(k);}try{const extraMap=new Map();for(const [key,value] of Object.entries(JSON.parse(incoming.extra_bib_fields||"{}")))extraMap.set(key.toLowerCase(),{key,value});for(const [key,value] of Object.entries(JSON.parse(existing.extra_bib_fields||"{}"))){const previous=extraMap.get(key.toLowerCase());if(previous&&previous.value!==value)conflicts.push("extra_bib_fields."+key);extraMap.set(key.toLowerCase(),{key,value});}record.extra_bib_fields=JSON.stringify(Object.fromEntries([...extraMap.values()].map(x=>[x.key,x.value])));}catch{conflicts.push("extra_bib_fields (invalid JSON; existing value retained)");}return {record,conflicts};}
// Internal link only: allow an empty value or an absolute HTTP(S) URL without credentials.
function validFulltextURL(value){
 if(value==="")return true;
 if(typeof value!=="string"||/[\s\\\x00-\x1f\x7f]/.test(value))return false;
 const m=/^https?:\/\/([A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9.])?|\[[0-9A-Fa-f:.]+\])(?::([0-9]{1,5}))?(?:[\/?#][^\s\\\x00-\x1f\x7f]*)?$/i.exec(value);
 if(!m||(m[2]!==undefined&&Number(m[2])>65535))return false;
 // Align browser and server on DNS labels and canonical IPv4; reject shorthand/hex IPv4.
 if(m[1][0]!=="["){
  const labels=m[1].replace(/\.$/,"").split(".");
  if(labels.some(x=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(x)))return false;
  if(/^(?:[0-9]+|0x[0-9a-f]*)$/i.test(labels[labels.length-1])&&(labels.length!==4||labels.some(x=>!/^(?:0|[1-9][0-9]{0,2})$/.test(x)||Number(x)>255)))return false;
 }
 try{const u=new URL(value);return (u.protocol==="http:"||u.protocol==="https:")&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}
}
function check(r,others=[]){
 const errors=[],warnings=[];const err=x=>errors.push(x),warn=x=>warnings.push(x);
 if(!r.bib_key||/[\s{},#%\\="()]/.test(r.bib_key))err("Invalid/missing BibTeX key");
 if(!types.includes(r.entry_type))err("Unsupported entry type");
 if(!r.title.trim())err("Missing title");
 if(r.doi&&!/^10\.\d{4,9}\/\S+$/.test(doi(r.doi)))err("Invalid DOI syntax");
 if(!doi(r.doi)&&!r.url.trim())err("Missing DOI and URL");
 if(!validFulltextURL(r.fulltext_url??""))err("Invalid full-text URL (HTTP/HTTPS only)");
 if(matches(r,others).length)err("Duplicate DOI or BibTeX key");
 if(r.publication_type&&!publications.includes(r.publication_type))err("Invalid publication type");
 for(const [k,domain] of Object.entries(domains)){const a=labels(r[k]);if(a.some(x=>!domain.includes(x))||new Set(a).size!==a.length)err(`Invalid/repeated ${k} labels`);if(k!=="p"&&a.join(";")!==a.slice().sort().join(";"))err(`${k} labels must be sorted`);}
 const tags=labels(r.publication_tags);if(tags.some(v=>! /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(v))||new Set(tags).size!==tags.length)err("Invalid/repeated publication tags");
 if(!["","core","supporting","background"].includes(r.category))err("Invalid category");
 if(!["","metadata","abstract","fulltext_reviewed","evidence_verified"].includes(r.evidence))err("Invalid evidence");
 if(r.evidence==="evidence_verified"&&!r.basis.trim())err("Evidence verified requires basis");
 try{const x=JSON.parse(r.extra_bib_fields||"{}");if(!x||Array.isArray(x)||typeof x!=="object")throw Error("Expected JSON object");const seen=new Set();for(const [k,v] of Object.entries(x)){const low=k.toLowerCase();if(!/^[a-z][a-z0-9_-]*$/i.test(k)||fields.includes(low)||["id","entrytype"].includes(low)||seen.has(low)||typeof v!=="string")throw Error("Invalid/reserved extra field: "+k);seen.add(low);}}catch(e){err("extra_bib_fields: "+e.message);}
 if(r.year&&!/^\d{4}$/.test(r.year))warn("Nonstandard year");
 if(["article","inproceedings","conference"].includes(r.entry_type))for(const k of ["author","year",r.entry_type==="article"?"journal":"booktitle"])if(!r[k].trim())warn("Citation metadata incomplete: "+k);
 if(!r.k&&!r.c&&!r.p)warn("Unclassified");
 for(const x of others)if(similar(r.title,x.title))warn("Similar title: "+x.bib_key);
 return {errors,warnings};
}

// Import is intentionally separate from Open CSV. Preserve column presence and never
// mutate the live catalogue. Only a caller's explicit selections can apply changes.
function parseImportCSV(source){
 const cells=parseCSVCells(source),header=cells.shift();
 if(!header||!header.length||header.some(k=>!fields.includes(k)))throw Error("Unknown or missing CSV import column");
 if(new Set(header).size!==header.length)throw Error("Duplicate CSV import column");
 if(!header.includes("bib_key")&&!header.includes("doi"))throw Error("CSV import requires bib_key or doi");
 if(!cells.length)throw Error("CSV import contains no records");
 const entries=cells.map((a,i)=>{
  if(a.length!==header.length)throw Error("CSV row "+(i+2)+": expected "+header.length+" fields");
  const values=Object.fromEntries(header.map((k,j)=>[k,a[j]]));
  if(Object.values(values).some(v=>v.includes("\x00")))throw Error("CSV row "+(i+2)+": NUL character");
  // Accept old full schema abstract stored in extras, without losing other fields.
  if(!header.includes("abstract")&&values.extra_bib_fields){
   let extras;try{extras=JSON.parse(values.extra_bib_fields);}catch{throw Error("CSV row "+(i+2)+": invalid extra_bib_fields");}
   if(extras&&typeof extras==="object"&&!Array.isArray(extras)){
    const keys=Object.keys(extras).filter(k=>k.toLowerCase()==="abstract");
    if(keys.length>1||keys.length&&typeof extras[keys[0]]!=="string")throw Error("CSV row "+(i+2)+": invalid/conflicting legacy abstract");
    if(keys.length){values.abstract=extras[keys[0]];delete extras[keys[0]];values.extra_bib_fields=Object.keys(extras).length?JSON.stringify(extras):"";}
   }
  }
  return {line:i+2,values};
 });
 return {header:[...header],entries};
}
const evidenceRank=v=>["","metadata","abstract","fulltext_reviewed","evidence_verified"].indexOf(v);
function importPreview(source,rows){
 const parsed=parseImportCSV(source),entries=parsed.entries;
 const keyOf=r=>String(r.bib_key||"").toLowerCase(),doiOf=r=>doi(r.doi);
 const sameKey=(a,b)=>!!keyOf(a)&&keyOf(a)===keyOf(b);
 const sameDOI=(a,b)=>!!doiOf(a)&&doiOf(a)===doiOf(b);
 const plans=entries.map(({line,values},i)=>{
  const errors=[],warnings=[],hits=rows.map((r,index)=>({r,index})).filter(({r})=>sameKey(r,values)||sameDOI(r,values));
  if(!keyOf(values)&&!doiOf(values))errors.push("Missing bib_key and DOI");
  if(values.bib_key&&/[\s{},#%\\="()]/.test(values.bib_key))errors.push("Invalid BibTeX key");
  if(values.doi&&!/^10\.\d{4,9}\/\S+$/.test(doiOf(values)))errors.push("Invalid DOI syntax");
  if(entries.some((e,j)=>j!==i&&(sameKey(e.values,values)||sameDOI(e.values,values))))errors.push("Duplicate identity inside import");
  const target=hits.length===1?hits[0].index:null,old=target===null?null:rows[target];
  const alias=!!old&&!!values.bib_key&&!sameKey(old,values);
  if(hits.length>1)errors.push("BibKey/DOI match different catalogue records");
  if(old&&sameKey(old,values)&&doiOf(old)&&doiOf(values)&&!sameDOI(old,values))errors.push("Matching BibKey has a different DOI");
  if(old&&entries.some((e,j)=>j!==i&&(sameKey(old,e.values)||sameDOI(old,e.values))))errors.push("Multiple import rows target the same catalogue record");
  if(alias)warnings.push("DOI matches existing record; retain BibKey "+old.bib_key);
  const titleHits=values.title?rows.map((r,index)=>({r,index})).filter(({r,index})=>index!==target&&similar(values.title,r.title)).map(({r})=>r.bib_key):[];
  if(titleHits.length)warnings.push("Similar title: "+titleHits.join(", ")+"; review identity before adding/updating");
  if(values.title&&entries.some((e,j)=>j!==i&&e.values.title&&similar(values.title,e.values.title)))warnings.push("Similar title inside import; review versions");
  const proposed=old?{...old}:{...blank()};
  const changes=[],protectedFields=[];
  for(const [field,value] of Object.entries(values)){
   if(field==="bib_key"&&old)continue;
   const current=String(proposed[field]??"");
   if(value===current)continue;
   if(!value&&old){if(current)protectedFields.push({field,current,incoming:value,reason:"Empty input preserves existing value"});continue;}
   if(field==="doi"&&old&&doiOf(old)&&sameDOI(old,values))continue;
   const evidenceUpgrade=field==="evidence"&&evidenceRank(value)>evidenceRank(current);
   changes.push({field,current,incoming:value,requiresConfirmation:!!current||evidenceUpgrade,evidenceUpgrade});
   proposed[field]=value;
  }
  const validation=check(proposed,rows.filter((_,index)=>index!==target));
  errors.push(...validation.errors);warnings.push(...validation.warnings);
  // A conflict or invalid row can only be skipped. A similar title/alias requires
  // deliberate identity confirmation; it is never used as a match.
  const action=errors.length?"conflict":old?(changes.length||protectedFields.length?"update":"skip"):"add";
  return {line,values:{...values},target,existing:old?{...old}:null,proposed,changes,protectedFields,errors:[...new Set(errors)],warnings:[...new Set(warnings)],requiresIdentityConfirmation:alias||titleHits.length>0||warnings.some(w=>w.startsWith("Similar title inside")),action};
 });
 return {header:parsed.header,plans,snapshot:csv(rows),counts:Object.fromEntries(["add","update","skip","conflict"].map(a=>[a,plans.filter(p=>p.action===a).length]))};
}
function applyImport(preview,rows,selections){
 if(!preview||preview.snapshot!==csv(rows))throw Error("Catalogue changed; recreate import preview");
 if(!Array.isArray(selections))throw Error("Explicit import selections required");
 const next=rows.map(r=>({...r})),seen=new Set(),applied=[];
 for(const choice of selections){
  if(!choice||!Number.isInteger(choice.line)||seen.has(choice.line))throw Error("Invalid or repeated import selection");
  seen.add(choice.line);
  const p=preview.plans.find(x=>x.line===choice.line);
  if(!p)throw Error("Unknown import row");
  if(choice.action==="skip")continue;
  if(p.action==="conflict"||choice.action!==p.action||!["add","update"].includes(choice.action))throw Error("Import row "+p.line+": unresolved conflict or invalid action");
  if(p.requiresIdentityConfirmation&&choice.confirmIdentity!==true)throw Error("Import row "+p.line+": identity confirmation required");
  if(choice.noteSections!==undefined&&(!Array.isArray(choice.fields)||!choice.fields.includes("notes")))throw Error("Select notes before merging sections");
  if(!Array.isArray(choice.fields)||new Set(choice.fields).size!==choice.fields.length)throw Error("Explicit unique field selection required");
  const allowed=new Map([...p.changes,...p.protectedFields].map(x=>[x.field,x]));
  const record=p.existing?{...next[p.target]}:blank();
  for(const field of choice.fields){
   const change=allowed.get(field);
   if(!change)throw Error("Field not present in preview: "+field);
   if(p.protectedFields.some(x=>x.field===field)&&!(choice.clearFields||[]).includes(field))throw Error("Explicit clear confirmation required: "+field);
   if(change.evidenceUpgrade&&choice.confirmEvidence!==true)throw Error("Explicit evidence upgrade confirmation required");
   if(field==="notes"&&p.existing&&noteDiff(record.notes,change.incoming)!==null&&choice.noteSections===undefined)throw Error("Structured notes require explicit section selection");
   record[field]=field==="notes"&&choice.noteSections!==undefined?mergeNoteSections(record.notes,change.incoming,choice.noteSections):change.incoming;
  }
  if(choice.action==="update")next[p.target]=record;else next.push(record);
  applied.push({line:p.line,action:choice.action,bib_key:record.bib_key});
 }
 // Validate the complete proposed catalogue, including selected rows interacting
 // with one another. Failure leaves input untouched (no partial commit).
 const errors=next.flatMap((r,i)=>check(r,next.filter((_,j)=>j!==i)).errors.map(e=>r.bib_key+": "+e));
 if(errors.length)throw Error("Import validation failed: "+errors.join("; "));
 return {rows:next,applied};
}


const noteSpec=Object.freeze([
 ["summary","A. Summary"],["ex_summary","B. Executive Summary"],
 ["research_problem","1. Research Problem"],["threat_model","2. Threat Model"],
 ["proposed_mechanism","3. Proposed Mechanism"],["evaluation_results","4. Evaluation & Results"],
 ["limitations","5. Limitations"],["research_relevance","6. Research Relevance"]
].map(([id,heading])=>Object.freeze({id,heading,name:heading.slice(3)})));
const noteNames=Object.freeze(noteSpec.map(s=>s.name));
function noteSections(value){
 const text=String(value??""),starts=[];let fence=null,offset=0;
 for(const match of text.matchAll(/[^\r\n]*(?:\r\n|\r|\n|$)/g)){
  if(!match[0])continue;
  const line=match[0].replace(/[\r\n]+$/,""),end=offset+match[0].length;
  const fm=/^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(line);
  if(fence){if(fm&&fm[1][0]===fence[0]&&fm[1].length>=fence.length&&!fm[2].trim())fence=null;}
  else if(fm)fence=fm[1];
  else if(/^##(?:\s|$)/.test(line)){
   const spec=noteSpec.find(x=>line==="## "+x.heading);
   if(!spec)return null;
   starts.push({...spec,start:offset,bodyStart:end});
  }
  offset=end;
 }
 const spec=starts.length===6?noteSpec.slice(2):noteSpec;
 if(fence||starts.length!==spec.length||starts.some((x,i)=>x.id!==spec[i].id)||text.slice(0,starts[0]?.start).trim())return null;
 return starts.map((x,i)=>{
  const end=starts[i+1]?.start??text.length,raw=text.slice(x.bodyStart,end);
  return {id:x.id,name:x.name,heading:x.heading,start:x.bodyStart,end,body:raw.replace(/^(?:\r\n|\r|\n)+|(?:\r\n|\r|\n)+$/g,"")};
 });
}
function noteDisplaySections(text){
 const parts=noteSections(text);if(!parts)return null;
 return noteSpec.map(s=>parts.find(p=>p.id===s.id)||{...s,body:"",missing:true});
}
function noteSummary(text){return noteSections(text)?.find(p=>p.id==="summary")?.body.trim()||"";}
function noteTemplate(bodies={},version=2){
 const spec=version===1?noteSpec.slice(2):noteSpec;
 return spec.map((s,i)=>"## "+s.heading+"\n\n"+String((Array.isArray(bodies)?bodies[i]:bodies[s.id])??"")).join("\n\n")+"\n";
}
function replaceNoteSection(text,id,body){
 const parts=noteSections(text),spec=noteSpec.find(x=>x.id===id);
 if(!parts||!spec)throw Error("Invalid structured notes or section key");
 const replacement=String(body).replace(/^(?:\r\n|\r|\n)+|(?:\r\n|\r|\n)+$/g,"");
 const nl=text.includes("\r\n")?"\r\n":text.includes("\r")&&!text.includes("\n")?"\r":"\n";
 const p=parts.find(x=>x.id===id);
 if(!p){
  if(!["summary","ex_summary"].includes(id))throw Error("Unknown section key");
  if(!replacement.trim())return text;
  const prefix=noteSpec.slice(0,2).map(s=>"## "+s.heading+nl+nl+(s.id===id?replacement:"")+nl+nl).join("");
  const next=prefix+text;if(!noteSections(next))throw Error("Invalid heading or unclosed fence");return next;
 }
 if(replacement===p.body)return text;
 const next=text.slice(0,p.start)+nl+replacement+nl+(p.end<text.length?nl:"")+text.slice(p.end);
 if(!noteSections(next))throw Error("Invalid heading or unclosed fence");return next;
}
function noteDiff(current,incoming){
 const a=noteSections(current),b=noteSections(incoming);if(!a||!b)return null;
 return b.flatMap(p=>{const before=a.find(x=>x.id===p.id)?.body||"";return before===p.body?[]:[{id:p.id,name:p.heading,current:before,incoming:p.body}];});
}
function mergeNoteSections(current,incoming,ids){
 const diff=noteDiff(current,incoming);if(!diff||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error("Invalid notes section selection");
 let next=current;for(const id of ids){const p=diff.find(x=>x.id===id);if(!p)throw Error("Unknown or unchanged notes section");next=replaceNoteSection(next,id,p.incoming);}return next;
}

function parseBib(text){
 // Recursive value parser: braced/quoted values, bare tokens, # concatenation, @string.
 // Reject unsupported structural constructs and unresolved macros rather than drop data.
 // Scopus prefixes exports with a plain-text provider and export-date header.
 // Accept only this known header, leaving arbitrary malformed input rejected.
 let i=0;const s=text.replace(/^\uFEFF/,"").replace(/^\s*Scopus[ \t]*\r?\n[ \t]*EXPORT DATE:[^\r\n]*(?:\r?\n|$)/i,""),macros=Object.create(null),result=[];
 "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").forEach((m,j)=>macros[m]="January February March April May June July August September October November December".split(" ")[j]);
 const fail=m=>{throw Error(`${m} (offset ${i})`);};
 const ws=()=>{while(i<s.length){if(/\s/.test(s[i]))i++;else if(s[i]==="%"){while(i<s.length&&s[i]!=="\n")i++;}else break;}};
 const take=c=>{ws();if(s[i]!==c)fail("Expected "+c);i++;};
 const nameRaw=()=>{ws();const m=/^[a-zA-Z][a-zA-Z0-9_-]*/.exec(s.slice(i));if(!m)fail("Expected identifier");i+=m[0].length;return m[0];};
 const name=()=>nameRaw().toLowerCase();
 function group(open){const close=open==="{"?"}":'"';i++;let start=i,depth=0;while(i<s.length){const c=s[i];if(c==="\\"){i+=2;continue;}if(c==="{" ){depth++;i++;continue;}if(c==="}"&&depth>0){depth--;i++;continue;}if(c===close&&depth===0){const v=s.slice(start,i);i++;return v;}if(c==="}"&&depth===0)fail("Unbalanced brace");i++;}fail("Unclosed value");}
 function atom(){ws();if(s[i]==="{"||s[i]==='"')return group(s[i]);const m=/^[^,\s#{}()"]+/.exec(s.slice(i));if(!m)fail("Expected value");i+=m[0].length;const v=m[0];if(/^\d+$/.test(v))return v;if(Object.hasOwn(macros,v.toLowerCase()))return macros[v.toLowerCase()];fail("Unresolved macro "+v);}
 function value(){let v=atom();ws();while(s[i]==="#"){i++;v+=atom();ws();}return v;}
 while(true){ws();if(i>=s.length)break;if(s[i]!=="@")fail("Unexpected text outside entry");i++;const kind=name();ws();const open=s[i++];if(!["{","("].includes(open))fail("Expected entry delimiter");const close=open==="{"?"}":")";
 if(kind==="preamble")fail("Preambles unsupported; use Python review");
 if(kind==="comment"){i--;if(open==="{" ){group("{");continue;}fail("Parenthesized comments unsupported");}
 if(kind==="string"){const k=name();take("=");macros[k]=value();ws();if(s[i]===",")i++;take(close);continue;}
 ws();const m=/^[^,\s{}()]+/.exec(s.slice(i));if(!m)fail("Missing entry key");const r=blank();r.bib_key=m[0];i+=m[0].length;r.entry_type=kind;r.evidence="metadata";take(",");let extras=Object.create(null),seen=new Set();
 while(true){ws();if(s[i]===close){i++;break;}const raw=nameRaw(),k=raw.toLowerCase();if(seen.has(k))fail("Duplicate field "+k);seen.add(k);take("=");const v=value();if(scientific.includes(k)||["bib_key","entry_type","extra_bib_fields"].includes(k))fail("Reserved field "+k);if(fields.includes(k))r[k]=v;else extras[raw]=v;ws();if(s[i]===","){i++;continue;}if(s[i]===close){i++;break;}fail("Expected field separator");}
 if(Object.keys(extras).length)r.extra_bib_fields=JSON.stringify(extras);result.push(r);
 }
 if(!result.length)throw Error("No BibTeX entries parsed");return result;
}
function abstractText(value){return String(value||"").replace(/<\/?(?:[\w-]+:)?(?:p|br|sec|title|abstract)\b[^>]*>/gi,"\n").replace(/<\/?[a-z][\w:-]*(?:\s[^<>]*?)?\/?>/gi,"").replace(/&(?:amp|lt|gt|quot|apos|#39|nbsp);/g,m=>({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'","&#39;":"'","&nbsp;":" "})[m]).trim();}
function crossref(m){const r=blank(),type=m.type;const map={"journal-article":"article","proceedings-article":"inproceedings","book":"book","book-chapter":"incollection","report":"techreport","dissertation":"phdthesis","posted-content":"misc"};r.entry_type=map[type]||"misc";r.publication_type=({"journal-article":"journal","proceedings-article":"conference","book":"book","report":"technical_report","dissertation":"thesis","posted-content":"preprint"})[type]||"";r.title=m.title?.[0]||"";r.abstract=abstractText(m.abstract);r.author=(m.author||[]).map(a=>a.name||[a.family,a.given].filter(Boolean).join(", ")).filter(Boolean).join(" and ");r.year=String((m.published||m.issued||{})["date-parts"]?.[0]?.[0]||"");r.doi=doi(m.DOI);r.url=m.URL||"";r[r.entry_type==="article"?"journal":"booktitle"]=m["container-title"]?.[0]||"";for(const [f,k] of [["volume","volume"],["number","issue"],["pages","page"],["publisher","publisher"]])r[f]=String(m[k]||"");r.evidence="metadata";r.bib_key=suggestKey(r);return r;}
function datacite(m){const r=blank();const t=m.types?.resourceTypeGeneral;const map={JournalArticle:["article","journal"],ConferencePaper:["inproceedings","conference"],Book:["book","book"],Dissertation:["phdthesis","thesis"],Report:["techreport","technical_report"],Preprint:["misc","preprint"]};[r.entry_type,r.publication_type]=map[t]||["misc",""];r.title=m.titles?.[0]?.title||"";r.abstract=abstractText((m.descriptions||[]).find(d=>d.descriptionType==="Abstract")?.description);r.author=(m.creators||[]).map(a=>a.familyName?[a.familyName,a.givenName].filter(Boolean).join(", "):a.name||"").filter(Boolean).join(" and ");r.year=String(m.publicationYear||"");r.doi=doi(m.doi);r.url=m.url||"";r.publisher=m.publisher||"";r.evidence="metadata";r.bib_key=suggestKey(r);return r;}
function abstractFromIndex(index){
 if(!index||typeof index!=="object"||Array.isArray(index))return "";
 const words=[];
 for(const [word,positions] of Object.entries(index)){
  if(!Array.isArray(positions))throw Error("Invalid abstract index");
  for(const i of positions){if(!Number.isInteger(i)||i<0||i>100000||words[i]!==undefined)throw Error("Invalid abstract position");words[i]=word;}
 }
 if(!words.length)return "";
 for(let i=0;i<words.length;i++)if(words[i]===undefined)throw Error("Incomplete abstract index");
 return words.join(" ");
}
function abstractSources(d){
 return [
  ["Crossref","https://api.crossref.org/works/"+encodeURIComponent(d),x=>({doi:x?.message?.DOI,text:abstractText(x?.message?.abstract)})],
  ["DataCite","https://api.datacite.org/dois/"+encodeURIComponent(d),x=>({doi:x?.data?.attributes?.doi,text:abstractText(x?.data?.attributes?.descriptions?.find(v=>v.descriptionType==="Abstract")?.description)})],
  ["OpenAlex","https://api.openalex.org/works/https://doi.org/"+encodeURIComponent(d)+"?select=doi,abstract_inverted_index",x=>({doi:x?.doi,text:abstractFromIndex(x?.abstract_inverted_index)})],
  ["Semantic Scholar","https://api.semanticscholar.org/graph/v1/paper/"+encodeURIComponent("DOI:"+d)+"?fields=externalIds,abstract",x=>({doi:x?.externalIds?.DOI,text:abstractText(x?.abstract)})]
 ];
}
async function retrieveAbstract(value,fetchJSON,{skip=[],onProgress=()=>{}}={}){
 const d=doi(value);if(!/^10\.\d{4,9}\/\S+$/.test(d))throw Error("Invalid DOI syntax");
 const attempts=[];
 for(const [provider,url,extract] of abstractSources(d)){
  if(skip.includes(provider))continue;
  onProgress(provider);
  try{
   const result=extract(await fetchJSON(url));
   if(doi(result.doi)!==d)throw Error("Returned DOI missing or different");
   if(result.text.trim())return {abstract:result.text,provider,attempts};
   attempts.push({provider,status:"No abstract"});
  }catch(error){attempts.push({provider,status:error.message||String(error)});}
 }
 return {abstract:"",provider:"",attempts};
}
function withAbstractSource(basis,provider){
 const marker="Abstract source: ";
 return [String(basis||"").split("\n").filter(line=>!line.startsWith(marker)).join("\n").trim(),marker+provider].filter(Boolean).join("\n");
}
async function lookupDOI(value,fetchJSON,{onProgress=()=>{}}={}){
 const d=doi(value);if(!/^10\.\d{4,9}\/\S+$/.test(d))throw Error("Invalid DOI syntax");
 let record,provider;const attempts=[],tried=[];
 for(const [name,url] of abstractSources(d).slice(0,2)){
  tried.push(name);onProgress(name);
  try{
   const data=await fetchJSON(url);
   const raw=name==="Crossref"?data?.message:data?.data?.attributes;
   if(!raw)throw Error("Invalid "+name+" response");
   const mapped=name==="Crossref"?crossref(raw):datacite(raw);
   if(doi(mapped.doi)!==d)throw Error("Returned DOI differs from requested DOI");
   record=mapped;provider=name;break;
  }catch(error){attempts.push({provider:name,status:error.message||String(error)});}
 }
 if(!record)throw Error(attempts.map(a=>a.provider+": "+a.status).join("; "));
 record.basis="Metadata: "+provider+" DOI lookup";
 let abstractProvider=record.abstract?provider:"";
 if(!record.abstract){
  attempts.push({provider,status:"No abstract"});
  const result=await retrieveAbstract(d,fetchJSON,{skip:tried,onProgress});
  attempts.push(...result.attempts);
  record.abstract=result.abstract;abstractProvider=result.provider;
 }
 if(abstractProvider)record.basis=withAbstractSource(record.basis,abstractProvider);
 return {record,provider,abstractProvider,attempts};
}
function suggestKey(r){const a=r.author.split(" and ")[0].split(",")[0].trim().split(/\s+/).pop()||"ref";const word=r.title.replace(/[{}]/g,"").split(/\s+/).find(x=>x.length>3)||"work";return (a+(r.year||"nd")+word).normalize("NFKD").replace(/[^a-zA-Z0-9_-]/g,"").toLowerCase()||"reference";}
function uniqueRows(rows){const seen=new Set();return rows.filter((r,i)=>{const key=String(r.bib_key||"").trim().toLowerCase();if(!key)return true;if(seen.has(key))return false;seen.add(key);return true;});}
function stats(rows,field,primary=false){const out=new Map();for(const r of uniqueRows(rows)){let a=domains[field]?labels(r[field]):field==="concepts"?(r.concepts||"").split(";").map(v=>v.trim()).filter(Boolean):[field==="venue"?(r.journal||r.booktitle||r.publisher||r.institution):r[field]];if(primary&&field==="p")a=a.slice(0,1);if(!a.length||!a[0])a=["Unassigned"];for(const v of new Set(a))out.set(v,(out.get(v)||0)+1);}return [...out].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
function matrix(rows,x,y,primary=false){rows=uniqueRows(rows);const get=(r,f)=>{let a=domains[f]?labels(r[f]):[r[f]||"Unassigned"];if(primary&&f==="p")a=a.slice(0,1);return a;};const xs=domains[x]||[...new Set(rows.flatMap(r=>get(r,x)))].sort(),ys=domains[y]||[...new Set(rows.flatMap(r=>get(r,y)))].sort();return {xs,ys,values:xs.map(a=>ys.map(b=>rows.filter(r=>get(r,x).includes(a)&&get(r,y).includes(b)).length))};}

// Presentation-only ordering: never mutate the source rows or their label order.
const sortModes=Object.freeze({new:["year",-1],old:["year",1],title:["title",1],title_desc:["title",-1],k_asc:["k",1],k_desc:["k",-1],c_asc:["c",1],c_desc:["c",-1],p_asc:["p",1],p_desc:["p",-1],category_asc:["category",1],category_desc:["category",-1]});
function sortPublications(rows,mode="new"){
 const [field,direction]=sortModes[mode]||sortModes.new;
 const category=["core","supporting","background"];
 const year=r=>/^\d{4}$/.test(String(r.year||""))?Number(r.year):null;
 const text=v=>String(v||"").trim();
 const labelKey=(r,f)=>{
  const values=labels(text(r[f])).map(v=>v.trim());
  const valid=f==="p"?values.slice(0,1):values;
  const keys=[...new Set(valid.filter(v=>domains[f].includes(v)))].sort();
  return keys.length?keys:null;
 };
 const key=r=>field==="year"?year(r):field==="title"?text(r.title)||null:field==="category"?(category.includes(r.category)?category.indexOf(r.category):null):labelKey(r,field);
 const compare=(a,b,dir=1)=>{
  if(a===null||b===null)return a===b?0:a===null?1:-1;
  if(Array.isArray(a)){for(let i=0;i<Math.min(a.length,b.length);i++){const c=a[i].localeCompare(b[i]);if(c)return c*dir;}return (a.length-b.length)*dir;}
  return (typeof a==="number"?a-b:String(a).localeCompare(String(b),undefined,{sensitivity:"base",numeric:true}))*dir;
 };
 return rows.slice().sort((a,b)=>compare(key(a),key(b),direction)||compare(year(a),year(b),-1)||compare(text(a.title)||null,text(b.title)||null)||compare(text(a.bib_key)||null,text(b.bib_key)||null));
}

// Export a validated snapshot, never mutate or silently deduplicate the catalogue.
function publicationExport(rows,settings={}){
 if(!rows.length)throw Error("No matching publications to export");
 const errors=[],warnings=[];
 for(const r of rows){const result=check(r,rows.filter(x=>x!==r));errors.push(...result.errors.map(e=>r.bib_key+": "+e));warnings.push(...result.warnings.map(e=>r.bib_key+": "+e));}
 if(errors.length)throw Error(errors.slice(0,20).join("\n"));
 return {schema:"publication-export-v1",count:rows.length,settings,records:rows.map(r=>({...r})),warnings};
}
function exportBib(rows){
 const report=publicationExport(rows),bibFields=fields.filter(f=>!scientific.includes(f)&&!["bib_key","entry_type","extra_bib_fields"].includes(f));
 const entries=report.records.map(r=>{
  const data={...Object.fromEntries(bibFields.filter(f=>r[f]!=="").map(f=>[f,r[f]])),...JSON.parse(r.extra_bib_fields||"{}")};
  return "@"+r.entry_type+"{"+r.bib_key+",\n"+Object.entries(data).map(([k,v])=>"  "+k+" = {"+v+"}").join(",\n")+"\n}";
 });
 const result=entries.join("\n\n")+"\n",parsed=parseBib(result);
 if(parsed.length!==report.records.length)throw Error("BibTeX export failed round-trip");
 const extras=r=>JSON.stringify(Object.entries(JSON.parse(r.extra_bib_fields||"{}")).sort(([a],[b])=>a.localeCompare(b)));
 for(let i=0;i<parsed.length;i++){const a=report.records[i],b=parsed[i];if(["bib_key","entry_type",...bibFields].some(f=>a[f]!==b[f])||extras(a)!==extras(b))throw Error("BibTeX round-trip failed for "+a.bib_key);}
 return result;
}
return {noteSpec,noteNames,noteSections,noteDisplaySections,noteSummary,noteTemplate,replaceNoteSection,noteDiff,mergeNoteSections,parseImportCSV,importPreview,applyImport,validFulltextURL,publicationExport,exportBib,sortModes,sortPublications,fields,scientific,types,publications,domains,labels,blank,doi,parseCSV,csv,matches,similarTitle:similar,mergeRecords,check,parseBib,crossref,datacite,lookupDOI,retrieveAbstract,withAbstractSource,uniqueRows,stats,matrix};
})();
