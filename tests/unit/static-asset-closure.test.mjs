import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const root=new URL("../../",import.meta.url), dist=new URL("dist/",root);
const json=async p=>JSON.parse(await readFile(new URL(p,root),"utf8"));
const manifest=await json("dist/build-manifest.json"), allow=await json("scripts/static-assets.json");
const paths=new Set(manifest.files.map(x=>x.path));
const base=new URL("https://example.invalid/hw-sec/");
function localAsset(ref,owner) {
  if(/^data:/i.test(ref)||ref.startsWith("#")) return null;
  assert.ok(ref&&!ref.startsWith("/")&&!ref.includes("\\"),owner+": non-relative asset "+ref);
  const url=new URL(ref,new URL(owner,base));
  assert.equal(url.origin,base.origin,owner+": external asset "+ref);
  assert.ok(url.pathname.startsWith(base.pathname),owner+": asset escapes Pages prefix "+ref);
  return decodeURIComponent(url.pathname.slice(base.pathname.length));
}
function verify(ref,owner) {
  const p=localAsset(ref,owner);
  if(p!==null)assert.ok(paths.has(p),owner+": missing asset "+p);
  return p;
}
test("R3.6 app allowlist is complete and has no unlisted non-vendor files",()=>{
  assert.deepEqual([...paths].filter(p=>!p.startsWith("vendor/")&&p!==".nojekyll").sort(),[...allow.app].sort());
  for(const p of ["config/publication-tags.yaml","templates/research-notes-template.md","core/catalogue-core.js","analytics/analytics-core.js","publications/manager.js"])assert.ok(paths.has(p),p);
  assert.ok([...paths].every(p=>!(/\.(csv|bib|pdf|map)$/i.test(p)||/(^|\/)(tests|fixtures|references|data|node_modules)(\/|$)/i.test(p))));
});
test("R3.6 HTML, CSS fonts and runtime icon references close under /hw-sec/",async()=>{
  const html=await readFile(new URL("index.html",dist),"utf8");
  const refs=[...html.matchAll(/<(?:script|link|img|source)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)].map(m=>m[1]);
  assert.equal(refs.length,17);
  for(const ref of refs)verify(ref,"index.html");
  const scriptOrder=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(scriptOrder,["core/catalogue-core.js","core/catalogue-state.js","vendor/echarts/echarts.min.js","analytics/chart-theme.js","analytics/analytics-core.js","analytics/analytics.js","core/publication-tags.js","vendor/markdown-it/markdown-it.min.js","vendor/katex/katex.min.js","workspace/notes-renderer.js","workspace/paper-workspace.js","publications/manager.js"]);
  let fonts=0;
  for(const css of [...paths].filter(p=>p.endsWith(".css"))){
    const text=(await readFile(new URL(css,dist),"utf8")).replace(/\/\*[\s\S]*?\*\//g,"");
    for(const m of text.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)){
      const p=verify((m[1]??m[2]??m[3]).trim(),css);
      if(p&&/\.(woff2?|ttf)$/.test(p))fonts++;
    }
    for(const m of text.matchAll(/@import\s+["']([^"']+)["']/gi))verify(m[1],css);
  }
  assert.ok(fonts>0,"KaTeX font references were checked");
  const analytics=await readFile(new URL("analytics/analytics.js",dist),"utf8");
  const iconList=analytics.match(/const icons=\[([^\]]+)\]/);
  assert.ok(iconList,"runtime icon list");
  const icons=JSON.parse("["+iconList[1]+"]");
  assert.equal(icons.length,6);
  for(const icon of icons)verify("vendor/icons/"+icon+".svg","index.html");
  const tags=await readFile(new URL("core/publication-tags.js",dist),"utf8");
  assert.ok(tags.includes('fetcher("config/publication-tags.yaml"'));
  verify("config/publication-tags.yaml","index.html");
  console.log("Asset closure: "+refs.length+" HTML references, "+fonts+" CSS font references, "+icons.length+" runtime icons");
});
test("R3.6 asset closure rejects missing, external and prefix-escaping references",()=>{
  assert.throws(()=>verify("missing.js","index.html"),/missing asset/);
  assert.throws(()=>verify("https://example.com/x.js","index.html"),/external asset/);
  assert.throws(()=>verify("/vendor/foo.js","index.html"),/non-relative/);
  assert.throws(()=>verify("../escape.js","index.html"),/escapes Pages prefix/);
  assert.equal(localAsset("data:image/svg+xml;base64,AA","index.html"),null);
});
