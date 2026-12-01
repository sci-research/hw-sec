"use strict";
const PublicationTags=(()=>{
 const idPattern=/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
 const keys=["id","name","venue","color","description"];
 // Deliberately restricted YAML configuration grammar, no dependencies or executable tags.
 function parse(source){
  if(typeof source!=="string"||source.length>262144)throw Error("Invalid or oversized publication configuration");
  const rows=[],root=new Set();let version=null,list=false,empty=false,current=null;
  const fail=(i,msg)=>{throw Error("YAML line "+(i+1)+": "+msg);};
  function scalar(raw,i){
   const s=raw.trim();
   if(s.startsWith('"')){
    const m=s.match(/^("(?:[^"\\]|\\.)*")(?:\s+#.*)?$/);
    if(!m)fail(i,"Invalid quoted string");
    try{return JSON.parse(m[1]);}catch{fail(i,"Use JSON-compatible double quotes");}
   }
   if(s.startsWith("'")){
    const m=s.match(/^'((?:[^']|'')*)'(?:\s+#.*)?$/);
    if(!m)fail(i,"Invalid single-quoted string");
    return m[1].replaceAll("''","'");
   }
   const v=s.replace(/\s+#.*$/,"").trim();
   if(!v||/^[!&*|>{}\[\]@#%]/.test(v)||/:\s/.test(v))fail(i,"Use a quoted or simple single-line string");
   return v;
  }
  function field(target,key,raw,i){
   if(!keys.includes(key)||Object.hasOwn(target,key))fail(i,"Unknown or duplicate field: "+key);
   target[key]=scalar(raw,i);
  }
  source.replace(/^\uFEFF/,"").split(/\r?\n/).forEach((line,i)=>{
   if(!line.trim()||line.trimStart().startsWith("#"))return;
   if(line.includes("\t"))fail(i,"Tabs are not supported");
   let m=line.match(/^([a-z_]+):\s*(.*?)\s*$/);
   if(m){
    const [,key,value]=m;if(root.has(key))fail(i,"Duplicate root key");root.add(key);current=null;
    if(key==="version"){if(!/^1(?:\s+#.*)?$/.test(value))fail(i,"Only version 1 is supported");version=1;list=false;}
    else if(key==="publications"){if(!/^(?:\[\])?(?:\s*#.*)?$/.test(value))fail(i,"Expected publication list or []");list=true;empty=value.startsWith("[]");}
    else fail(i,"Unknown root key: "+key);
    return;
   }
   if(!list||empty)fail(i,"Expected publications list");
   m=line.match(/^  - ([a-z_]+):\s*(.*)$/);
   if(m){current=Object.create(null);rows.push(current);field(current,m[1],m[2],i);return;}
   m=line.match(/^    ([a-z_]+):\s*(.*)$/);
   if(m&&current){field(current,m[1],m[2],i);return;}
   fail(i,"Expected two-space list indentation or four-space field indentation");
  });
  if(version!==1||!root.has("publications"))throw Error("Expected version: 1 and publications");
  const seen=new Set();
  return rows.map(row=>{
   if(!idPattern.test(row.id||"")||seen.has(row.id))throw Error("Invalid or duplicate publication ID: "+(row.id||"(missing)"));
   if(!row.name?.trim())throw Error("Missing name for "+row.id);
   if(row.color&&!/^#[0-9a-fA-F]{6}$/.test(row.color))throw Error("Invalid color for "+row.id+"; use quoted #RRGGBB");
   seen.add(row.id);
   return {id:row.id,name:row.name,venue:row.venue||"",color:row.color||"#206bc4",description:row.description||""};
  });
 }
 let entries=[],state="loading",error="";
 async function load(fetcher=fetch){
  state="loading";error="";
  try{const response=await fetcher("config/publication-tags.yaml",{cache:"no-store"});if(!response.ok)throw Error("HTTP "+response.status);entries=parse(await response.text());state="ready";}
  catch(e){entries=[];state="error";error=e.message;}
  return state;
 }
 const snapshot=()=>({state,error,entries:entries.map(x=>({...x}))});
 function choices(value,definitions=entries){
  const ids=value?value.split(";"):[];
  const known=new Set(definitions.map(x=>x.id));
  return {selected:ids,available:definitions,unknown:ids.filter(x=>!known.has(x))};
 }
 function selector(value,id){
  const root=document.createElement("div");root.className="publication-tag-selector";
  const input=document.createElement("input");input.id=id;input.type="text";input.value=value||"";input.placeholder="PUB-01;PUB-02";
  const note=document.createElement("p");note.className="publication-tag-note";
  const options=document.createElement("div");options.className="publication-tag-options";
  root.append(input,note,options);
  const redraw=()=>{
   const {selected,available,unknown}=choices(input.value);
   options.replaceChildren();
   note.textContent=state==="error"?"Configuration unavailable: "+error+". Existing IDs retained; manual entry is available.":state==="loading"?"Loading publication configuration…":available.length?"Select publication groups. Existing IDs not in configuration are retained.":"No publication groups configured. Edit config/publication-tags.yaml or enter IDs manually.";
   for(const entry of available){
    const label=document.createElement("label");label.className="publication-tag-option";
    const cb=document.createElement("input");cb.type="checkbox";cb.checked=selected.includes(entry.id);
    cb.onchange=()=>{const current=input.value?input.value.split(";"):[];input.value=(cb.checked?[...current.filter(x=>x!==entry.id),entry.id]:current.filter(x=>x!==entry.id)).join(";");input.dispatchEvent(new Event("input",{bubbles:true}));};
    const dot=document.createElement("span");dot.className="publication-tag-dot";dot.style.backgroundColor=entry.color;
    const text=document.createElement("span"),strong=document.createElement("strong"),sub=document.createElement("small");
    strong.textContent=entry.id+" · "+entry.name;sub.textContent=[entry.venue,entry.description].filter(Boolean).join(" · ");text.append(strong,sub);label.append(cb,dot,text);options.append(label);
   }
   if(unknown.length&&state!=="loading"){const warning=document.createElement("p");warning.className="notice";warning.textContent="Unconfigured IDs (preserved): "+unknown.join(", ");options.append(warning);}
  };
  input.addEventListener("input",redraw);redraw();
  return {root,input,refresh:redraw};
 }
 // Scope values use an explicit prefix so a real tag cannot collide with a sentinel.
 function ids(value){return [...new Set(String(value||"").split(";").map(x=>x.trim()).filter(Boolean))];}
 function matchesScope(record,scope){
  const assigned=ids(record.publication_tags);
  return !scope||scope==="unassigned"&&!assigned.length||scope.startsWith("tag:")&&assigned.includes(scope.slice(4));
 }
 function scopes(rows,definitions=entries){
  const works=new Map();
  for(const row of rows){const key=String(row.bib_key||"").trim().toLowerCase();if(!works.has(key))works.set(key,row);}
  const unique=[...works.values()],known=new Map(definitions.map(x=>[x.id,x])),observed=new Set(unique.flatMap(r=>ids(r.publication_tags)));
  const groups=[...known.keys(),...[...observed].filter(x=>!known.has(x)).sort((a,b)=>a.localeCompare(b))];
  return [{value:"",label:"All publications",count:unique.length},{value:"unassigned",label:"Unassigned",count:unique.filter(r=>!ids(r.publication_tags).length).length},...groups.map(id=>({value:"tag:"+id,label:known.has(id)?id+" · "+known.get(id).name:id+" (unconfigured)",count:unique.filter(r=>matchesScope(r,"tag:"+id)).length}))];
 }
 return {parse,load,snapshot,choices,selector,ids,matchesScope,scopes};
})();
