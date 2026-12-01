"use strict";
const NotesRenderer=(()=>{
 let md=null;
 function engine(){
  if(md)return md;
  if(typeof window.markdownit!=="function")return null;
  md=window.markdownit({html:false,linkify:false,typographer:false});
  // Prevent external image loads from imported notes. Links are user-initiated.
  md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml("[Image: "+tokens[i].content+"]");
  const old=md.renderer.rules.link_open||((tokens,i,o,e,self)=>self.renderToken(tokens,i,o));
  md.renderer.rules.link_open=(tokens,i,o,e,self)=>{tokens[i].attrSet("target","_blank");tokens[i].attrSet("rel","noopener noreferrer");return old(tokens,i,o,e,self);};
  md.inline.ruler.before("escape","note_math",(state,silent)=>{
   const pos=state.pos;if(state.src[pos]!=="$"||state.src[pos+1]==="$"||/\s/.test(state.src[pos+1]||" "))return false;
   let end=pos+1;while((end=state.src.indexOf("$",end))>=0){if(state.src[end-1]!=="\\"&&!/\s/.test(state.src[end-1])&&state.src[end+1]!=="$")break;end++;}
   if(end<0||state.src.slice(pos+1,end).includes("\n"))return false;
   if(!silent){const t=state.push("note_math","math",0);t.content=state.src.slice(pos+1,end);}
   state.pos=end+1;return true;
  });
  md.block.ruler.before("fence","note_math_block",(state,start,end,silent)=>{
   const line=n=>state.src.slice(state.bMarks[n]+state.tShift[n],state.eMarks[n]).trim();
   if(line(start)!=="$$")return false;let stop=start+1;while(stop<end&&line(stop)!=="$$")stop++;
   if(stop>=end)return false;if(silent)return true;
   const t=state.push("note_math_block","math",0);t.block=true;t.content=state.getLines(start+1,stop,0,false);state.line=stop+1;return true;
  });
  const math=(tokens,i,displayMode)=>{const source=tokens[i].content;try{if(window.katex)return window.katex.renderToString(source,{displayMode,throwOnError:false,trust:false,maxExpand:1000,maxSize:20});}catch{}return md.utils.escapeHtml(source);};
  md.renderer.rules.note_math=(t,i)=>math(t,i,false);
  md.renderer.rules.note_math_block=(t,i)=>math(t,i,true);
  return md;
 }
 function render(node,text){
  const parser=engine();node.replaceChildren();
  if(!parser){const pre=document.createElement("div");pre.className="notes-plain";pre.textContent=text||"No notes recorded.";node.append(pre);return;}
  // Only markdown-it output with raw HTML disabled, plus untrusted KaTeX math.
  node.innerHTML=parser.render(text||"*No notes recorded.*");
 }
 return {render};
})();
