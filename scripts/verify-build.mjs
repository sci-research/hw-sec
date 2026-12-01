import {readFile,readdir,lstat} from "node:fs/promises";
import {resolve,relative} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const root=fileURLToPath(new URL("../dist/",import.meta.url));
const manifest=JSON.parse(await readFile(resolve(root,"build-manifest.json"),"utf8"));
const expected=new Map(manifest.files.map(f=>[f.path,f]));
if(expected.size!==manifest.files.length) throw Error("Duplicate manifest path");
const seen=new Set();
async function walk(dir) {
  for(const n of await readdir(dir)) {
    const path=resolve(dir,n), p=relative(root,path).replaceAll("\\","/");
    const st=await lstat(path);
    if(st.isSymbolicLink()) throw Error("Symlink: "+p);
    if(/(?:^|\/)(?:data|tests|fixtures|references|local|node_modules)(?:\/|$)/i.test(p)||/\.(csv|bib|pdf|map)$/i.test(p)||/(?:^|\/)\.env(?:\.|$)/.test(p)) throw Error("Forbidden output: "+p);
    if(st.isDirectory()){await walk(path);continue;}
    if(!st.isFile()) throw Error("Unexpected file type: "+p);
    if(p==="build-manifest.json")continue;
    const f=expected.get(p);
    if(!f)throw Error("Unlisted output: "+p);
    const b=await readFile(path);
    if(b.length!==f.bytes||createHash("sha256").update(b).digest("hex")!==f.sha256)throw Error("Hash mismatch: "+p);
    seen.add(p);
  }
}
await walk(root);
if(seen.size!==expected.size||!seen.has("index.html")||!seen.has(".nojekyll"))throw Error("Incomplete artifact");
console.log("Verified "+seen.size+" assets; no unlisted files or forbidden data formats");
