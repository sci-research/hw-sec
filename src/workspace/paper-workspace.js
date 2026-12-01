"use strict";
const PaperWorkspace=(()=>{
 const fields=Object.freeze(["notes","concepts","basis","publication_tags","category","fulltext_url"]);
 const labels={notes:"Research notes",concepts:"Scientific concepts",basis:"Evidence basis",publication_tags:"Publication Tags",category:"Category",fulltext_url:"Full-text URL"};
 const actions={notes:"Apply notes",concepts:"Apply concepts",basis:"Apply basis",publication_tags:"Apply tags",category:"Apply category",fulltext_url:"Apply link"};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 function draft(record){
  const saved=Object.fromEntries(fields.map(f=>[f,String(record[f]||"")])),values={...saved};
  const check=f=>{if(!fields.includes(f))throw Error("Unknown workspace field");};
  return {get:f=>{check(f);return values[f];},set:(f,v)=>{check(f);values[f]=String(v);},saved:f=>{check(f);return saved[f];},dirty:f=>{check(f);return values[f]!==saved[f];},pending:()=>fields.filter(f=>values[f]!==saved[f]),accept:(f,v)=>{check(f);saved[f]=String(v);values[f]=saved[f];},discard:f=>{check(f);values[f]=saved[f];}};
 }
 function conceptValues(value){return [...new Set(String(value||"").split(";").map(x=>x.trim()).filter(Boolean))];}
 function normalize(field,value){
  if(!fields.includes(field))throw Error("Unknown workspace field");
  return field==="concepts"?conceptValues(value).join(";"):field==="fulltext_url"?String(value).trim():String(value);
 }
 function differs(rows,baseline,keys){return !baseline||rows.length!==baseline.length||rows.some((r,i)=>keys.some(k=>String(r[k]??"")!==String(baseline[i][k]??"")));}
 function mount(record,onSave,onChange=()=>{}){
  const d=draft(record),sections={},controllers={};let tagControl=null,busy=false,saving=false;
  function make(field){
   const shell=el("section",undefined,"paper-section workspace-section"),title=el("h3",labels[field]),status=el("span","Up to date","workspace-status"),head=el("div",undefined,"workspace-heading");status.setAttribute("role","status");head.append(title,status);shell.append(head);
   let editor,read,write,refresh=()=>{};
   if(field==="fulltext_url"){
    editor=el("input");editor.type="url";editor.placeholder="https://…";editor.id="workspace-fulltext-url";editor.setAttribute("aria-label",labels[field]);editor.value=d.get(field);read=()=>editor.value;write=v=>{editor.value=v;};editor.addEventListener("input",changed);
   }else if(field==="category"){
    editor=el("select");editor.setAttribute("aria-label","Category");
    for(const [value,label] of [["","Unassigned"],["core","Core"],["supporting","Supporting"],["background","Background"]]){const option=el("option",label);option.value=value;editor.append(option);}
    if(d.get(field)&&![...editor.options].some(o=>o.value===d.get(field))){const option=el("option","Invalid category: "+d.get(field));option.value=d.get(field);editor.append(option);}
    editor.value=d.get(field);read=()=>editor.value;write=v=>{editor.value=v;};editor.addEventListener("change",changed);
   }else if(field==="publication_tags"){
    tagControl=PublicationTags.selector(d.get(field),"workspace-publication-tags");editor=tagControl.root;read=()=>tagControl.input.value;write=v=>{tagControl.input.value=v;tagControl.refresh();};tagControl.input.setAttribute("aria-label",labels[field]);tagControl.input.addEventListener("input",changed);
   }else if(field==="concepts"){
    editor=el("div",undefined,"workspace-concepts");const chips=el("div",undefined,"workspace-chips"),entry=el("input"),add=el("button","Add"),line=el("div",undefined,"workspace-concept-add");entry.placeholder="Add scientific concept…";entry.setAttribute("aria-label","New scientific concept");add.type="button";line.append(entry,add);editor.append(chips,line);
    let value=d.get(field);
    const redraw=()=>{chips.replaceChildren();for(const c of conceptValues(value)){const chip=el("span",undefined,"workspace-chip"),remove=el("button","×");remove.type="button";remove.setAttribute("aria-label","Remove "+c);remove.onclick=()=>{value=conceptValues(value).filter(x=>x!==c).join(";");redraw();changed();};chip.append(el("span",c),remove);chips.append(chip);}if(!conceptValues(value).length)chips.append(el("span","No concepts assigned","workspace-help"));};
    const addConcept=()=>{const next=conceptValues([...conceptValues(value),entry.value].join(";")).join(";");entry.value="";if(next!==value){value=next;redraw();changed();}};
    add.onclick=addConcept;entry.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addConcept();}});
    // Typed text is also a draft, so navigation cannot silently discard it.
    entry.addEventListener("input",changed);
    read=()=>entry.value.trim()?conceptValues(value+";"+entry.value).join(";"):value;
    write=v=>{value=v;entry.value="";redraw();};redraw();
    refresh=()=>{};
   }else{
    editor=el("textarea");editor.rows=field==="notes"?8:5;editor.value=d.get(field);editor.placeholder=field==="notes"?"Record your analysis, limitations and open questions…":"Record source sections, pages, figures and tables…";editor.setAttribute("aria-label",labels[field]);read=()=>editor.value;write=v=>{editor.value=v;};editor.addEventListener("input",changed);
   }
   shell.append(editor);
   const help=el("p",field==="fulltext_url"?"Optional HTTP/HTTPS link to the full text. Clear the field and apply to remove it. This does not change evidence level.":field==="category"?"Reading priority for this reference. Changing category does not change evidence or publication tags.":field==="basis"?"Evidence basis does not automatically change the evidence level.":field==="concepts"?"Use Add or Enter to create concepts. Separate multiple concepts with semicolons.":field==="notes"?"Internal research notes; excluded from citation export.":"Choose publication groups or enter stable IDs manually.","workspace-help");
   const footer=el("div",undefined,"workspace-actions"),discard=el("button","Discard"),save=el("button",actions[field],"primary");discard.type=save.type="button";footer.append(discard,save);shell.append(help,footer);
   function sync(message=null,error=false){const pending=d.dirty(field);status.textContent=message||(pending?"Unsaved draft":"Up to date");status.className="workspace-status"+(error?" error":pending?" notice":"");save.disabled=discard.disabled=!pending||busy||saving;editor.querySelectorAll("input,button,textarea,select").forEach(n=>n.disabled=busy||saving);if(editor.matches("input,textarea,select"))editor.disabled=busy||saving;}
   function changed(){d.set(field,read());sync();onChange();}
   discard.onclick=()=>{d.discard(field);write(d.get(field));sync();onChange();};
   save.onclick=async()=>{
    if(busy||saving)return;
    d.set(field,read());if(!d.dirty(field))return;
    const value=normalize(field,d.get(field));
    saving=true;for(const c of Object.values(controllers))c.sync();sync("Applying…");onChange();
    let message,error=false;
    try{const result=await onSave(field,value,d.saved(field));if(result?.error)throw Error(result.error);d.accept(field,value);write(value);message=result?.message||"Applied to session — export CSV to keep changes";}
    catch(e){message=e.message;error=true;}
    finally{saving=false;for(const c of Object.values(controllers))c.sync();onChange();sync(message,error);}
   };
   controllers[field]={sync,refresh,focus:()=>editor.focus()};sync();return shell;
  }

  function makeNotes(){
   const shell=el("section",undefined,"paper-section workspace-section"),head=el("div",undefined,"workspace-heading"),status=el("span","Up to date","workspace-status"),host=el("div"),tools=el("div",undefined,"workspace-actions");
   status.setAttribute("role","status");head.append(el("h3","Research notes"),status);shell.append(head,tools,host);
   let mode="read",sourceDraft=d.saved("notes"),drafts=new Map(),opened=new Set(["summary","ex_summary","research_problem"]),error="",message="";
   const pending=()=>mode==="source"?sourceDraft!==d.saved("notes"):drafts.size>0;
   function syncDraft(){
    let next=d.saved("notes");
    if(mode==="source")next=sourceDraft;
    else for(const [id,value] of drafts){try{next=Catalogue.replaceNoteSection(next,id,value);}catch{next+="\n[Invalid unsaved section "+id+"]";}}
    d.set("notes",next);sync();onChange();
   }
   function sync(){
    status.textContent=error||message||(pending()?"Unsaved draft":"Up to date");status.className="workspace-status"+(error?" error":pending()?" notice":"");
    shell.querySelectorAll("button,textarea,input").forEach(n=>n.disabled=busy||saving);
   }
   const btn=(name,fn)=>{const b=el("button",name);b.type="button";b.onclick=fn;return b;};
   function render(){tools.replaceChildren();host.replaceChildren();
    tools.append(btn(mode==="source"?"Structured view":"Markdown source",()=>{
     if(pending()&&!confirm("Discard unsaved notes drafts before switching mode?"))return;
     drafts.clear();sourceDraft=d.saved("notes");mode=mode==="source"?"read":"source";error=message="";syncDraft();render();
    }));
    const parts=Catalogue.noteDisplaySections(d.saved("notes"));
    if(mode==="source"){
     const area=el("textarea");area.rows=14;area.value=sourceDraft;area.setAttribute("aria-label","Markdown source");const preview=el("div",undefined,"notes-markdown");NotesRenderer.render(preview,sourceDraft);
     area.oninput=()=>{sourceDraft=area.value;error=message="";NotesRenderer.render(preview,sourceDraft);syncDraft();};
     host.append(area,btn("Discard",()=>{sourceDraft=d.saved("notes");error=message="";syncDraft();render();}),btn("Apply notes",()=>persist(null)),preview);
    }else if(!parts){
     const view=el("div",undefined,"notes-markdown");NotesRenderer.render(view,d.saved("notes"));host.append(view);
     host.append(btn(d.saved("notes")?"Convert to structured notes":"Initialize template",()=>{
      if(pending())return;mode="source";
      // Preserve all legacy content verbatim in the first section, as a reviewable draft.
      sourceDraft=Catalogue.noteTemplate({research_problem:d.saved("notes")});error=message="";syncDraft();render();
     }));
     if(d.saved("notes"))host.append(el("p","Unstructured or noncanonical Markdown. Use source editor; conversion requires review.","workspace-help"));
    }else for(const p of parts){
     const box=el("details",undefined,"notes-section");box.open=opened.has(p.id)||drafts.has(p.id);box.ontoggle=()=>{if(box.open)opened.add(p.id);else opened.delete(p.id);};
     const title=el("summary",p.heading),body=el("div",undefined,"notes-section-body");box.append(title,body);host.append(box);
     if(drafts.has(p.id)){
      const area=el("textarea");area.rows=7;area.value=drafts.get(p.id);area.setAttribute("aria-label",p.name);
      const preview=el("div",undefined,"notes-markdown");
      NotesRenderer.render(preview,area.value);
      area.oninput=()=>{drafts.set(p.id,area.value);error=message="";NotesRenderer.render(preview,area.value);syncDraft();};
      const actions=el("div",undefined,"workspace-actions");actions.append(btn("Discard",()=>{drafts.delete(p.id);error=message="";syncDraft();render();}),btn("Apply section",()=>persist(p.id)));body.append(area,actions,preview);
     }else{
      const view=el("div",undefined,"notes-markdown");NotesRenderer.render(view,p.body);
      body.append(view,btn("Edit",()=>{drafts.set(p.id,p.body);opened.add(p.id);syncDraft();render();}));
     }
    }
    sync();
   }
   async function persist(id){
    if(busy||saving)return;
    const expected=d.saved("notes");let value;
    try{value=id===null?sourceDraft:Catalogue.replaceNoteSection(expected,id,drafts.get(id));}
    catch(e){error=e.message;sync();return;}
    if(value===expected){if(id!==null)drafts.delete(id);error=message="";syncDraft();render();return;}
    saving=true;error="";message="Applying…";for(const c of Object.values(controllers))c.sync();onChange();
    try{const result=await onSave("notes",value,expected);if(result?.error)throw Error(result.error);d.accept("notes",value);if(id===null)sourceDraft=value;else drafts.delete(id);message=result?.message||"Applied to session — export CSV to keep changes";}
    catch(e){error=e.message;message="";}
    finally{saving=false;syncDraft();for(const c of Object.values(controllers))c.sync();render();}
   }
   controllers.notes={sync,refresh:()=>{},focus:()=>host.querySelector("textarea")?.focus()};render();return shell;
  }

  for(const f of fields)sections[f]=f==="notes"?makeNotes():make(f);
  return {sections,draft:d,pending:()=>d.pending(),focus:field=>controllers[field]?.focus(),refreshTags:()=>{tagControl?.refresh();controllers.publication_tags.sync();},setBusy:v=>{if(busy===v)return;busy=v;for(const c of Object.values(controllers))c.sync();}};
 }
 return {fields,draft,conceptValues,normalize,differs,mount};
})();
