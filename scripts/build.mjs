import {readFile, writeFile, mkdir, readdir, lstat, realpath, copyFile, mkdtemp, rm, rename} from "node:fs/promises";
import {resolve, dirname, relative, sep, basename} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";

const root = fileURLToPath(new URL("../", import.meta.url));
const json = async p => JSON.parse(await readFile(p, "utf8"));
const sha = data => createHash("sha256").update(data).digest("hex");
const pkg = await json(resolve(root,"package.json"));
const lock = await json(resolve(root,"package-lock.json"));
const manifest = await json(resolve(root,"scripts/static-assets.json"));
const vendors = [
  ["@tabler/core","tabler",[["dist/css/tabler.min.css","tabler.min.css"]]],
  ["@tabler/icons","icons",["layout-dashboard","chart-line","chart-bar","grid-dots","affiliate","books"].map(n=>["icons/outline/"+n+".svg",n+".svg"])],
  ["echarts","echarts",[["dist/echarts.min.js","echarts.min.js"]]],
  ["markdown-it","markdown-it",[["dist/markdown-it.min.js","markdown-it.min.js"]]],
  ["katex","katex",[["dist/katex.min.js","katex.min.js"],["dist/katex.min.css","katex.min.css"]]]
];
const entries = new Map();
function safePath(p) {
  if(typeof p!=="string" || !/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(p) ||
    p.split("/").some(s=>s==="."||s===".."||s.startsWith("."))) throw Error("Unsafe path: "+p);
  return p;
}
function add(dest,src) {
  safePath(dest); if(entries.has(dest)) throw Error("Duplicate output: "+dest);
  entries.set(dest,src);
}
async function regularWithin(base,path) {
  const full=resolve(base,safePath(path));
  const rel=relative(base,full);
  if(rel.startsWith(".."+sep)||rel===".."||!rel) throw Error("Path escape: "+path);
  const st=await lstat(full);
  if(!st.isFile()||st.isSymbolicLink()) throw Error("Not regular file: "+path);
  const actual=await realpath(full), realBase=await realpath(base);
  if(!actual.startsWith(realBase+sep)) throw Error("Symlink escape: "+path);
  return full;
}
if(process.version!=="v"+pkg.engines.node) throw Error("Use Node "+pkg.engines.node+" (.nvmrc)");
if(lock.lockfileVersion!==3) throw Error("npm lockfile v3 required");
for(const group of ["dependencies","devDependencies"]) {
  const a=pkg[group], b=lock.packages?.[""]?.[group]||{};
  if(Object.keys(a).length!==Object.keys(b).length||Object.entries(a).some(([n,v])=>b[n]!==v)) throw Error("Manifest/lock mismatch: "+group);
}
if(!Array.isArray(manifest.app)||!manifest.app.includes("index.html")) throw Error("Missing application entry point");
for(const p of manifest.app) {
  safePath(p);
  if(!/\.(html|js|css|svg|png|webp|ico|yaml|md)$/.test(p)||/^(vendor|data|tests|fixtures|references|local)\//.test(p)||
    /(?:^|\/)(?:batch\d+|literature-catalogue|publication-tags\.local)(?:\.|\/|$)/i.test(p))
    throw Error("Forbidden application asset: "+p);
  // YAML/Markdown are limited to generic config/template paths.
  if(/\.(yaml|md)$/.test(p)&&!(/^(config|templates)\//.test(p))) throw Error("Not a generic config/template: "+p);
  add(p,await regularWithin(resolve(root,"src"),p));
}
for(const [name,folder,assets] of vendors) {
  const expected=pkg.dependencies[name], info=lock.packages?.["node_modules/"+name];
  if(!info||info.version!==expected||!/^sha512-/.test(info.integrity||"")) throw Error("Missing locked integrity/version: "+name);
  const base=resolve(root,"node_modules",name);
  const installed=await json(await regularWithin(base,"package.json"));
  if(installed.name!==name||installed.version!==expected) throw Error("Installed version mismatch: "+name);
  for(const [src,dest] of assets) add("vendor/"+folder+"/"+dest,await regularWithin(base,src));
  if(name==="katex") {
    const fonts=(await readdir(resolve(base,"dist/fonts"))).filter(n=>/^KaTeX_[A-Za-z0-9_-]+\.(woff2|woff|ttf)$/.test(n)).sort();
    if(!fonts.length) throw Error("Missing KaTeX fonts");
    for(const n of fonts) add("vendor/katex/fonts/"+n,await regularWithin(base,"dist/fonts/"+n));
  }
  const notices=(await readdir(base)).filter(n=>/^(LICENSE|NOTICE)(?:\.[A-Za-z0-9_-]+)?$/i.test(n)).sort();
  for(const n of notices) add("vendor/"+folder+"/"+n,await regularWithin(base,n));
  if(!notices.some(n=>/^LICENSE/i.test(n))) {
    if(name!=="@tabler/core"||expected!=="1.7.5") throw Error("Missing package license: "+name);
    add("vendor/tabler/LICENSE",await regularWithin(resolve(root,"scripts"),"licenses/tabler-core.LICENSE"));
  }
}
const dist=resolve(root,"dist");
const stage=await mkdtemp(resolve(root,".build-"));
try {
  const files=[];
  for(const [dest,src] of [...entries].sort(([a],[b])=>a<b?-1:a>b?1:0)) {
    const bytes=await readFile(src);
    if(!bytes.length) throw Error("Empty asset: "+dest);
    const out=resolve(stage,dest);
    await mkdir(dirname(out),{recursive:true});
    await copyFile(src,out);
    files.push({path:dest,bytes:bytes.length,sha256:sha(bytes)});
  }
  await writeFile(resolve(stage,".nojekyll"),"");
  files.push({path:".nojekyll",bytes:0,sha256:sha("")});
  await writeFile(resolve(stage,"build-manifest.json"),JSON.stringify({schema:1,dependencies:pkg.dependencies,lockSha256:sha(await readFile(resolve(root,"package-lock.json"))),files},null,2)+"\n");
  await rm(dist,{recursive:true,force:true});
  await rename(stage,dist);
  console.log("Built "+files.length+" allowlisted assets plus build-manifest.json");
} finally {
  await rm(stage,{recursive:true,force:true});
}
