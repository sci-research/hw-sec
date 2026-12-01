import {createServer} from "node:http";
import {readFile,lstat,realpath} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
const root=await realpath(fileURLToPath(new URL("../dist/",import.meta.url)));
const port=Number(process.env.PORT||8080);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("Invalid PORT");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".json":"application/json",".yaml":"text/plain; charset=utf-8",".md":"text/plain; charset=utf-8",".woff2":"font/woff2",".woff":"font/woff",".ttf":"font/ttf",".png":"image/png",".webp":"image/webp",".ico":"image/x-icon"};
createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{Allow:"GET, HEAD"});res.end();return;}
  try{
    let p=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    if(p==="/hw-sec"){res.writeHead(302,{Location:"/hw-sec/"});res.end();return;}
    if(p.startsWith("/hw-sec/"))p=p.slice(7);
    if(p==="/")p="/index.html";
    if(p.split("/").some(s=>s===".."||s==="." )||p.includes("\\"))throw Error("Invalid path");
    const file=resolve(root,"."+p), actual=await realpath(file);
    if(!actual.startsWith(root+sep)||!(await lstat(file)).isFile())throw Error("Not a file");
    const b=await readFile(actual);
    res.writeHead(200,{"Content-Type":types[extname(file)]||"application/octet-stream","Content-Length":b.length});
    res.end(req.method==="HEAD"?undefined:b);
  }catch{res.writeHead(404);res.end("Not found");}
}).listen(port,"127.0.0.1",()=>console.log("Preview: http://127.0.0.1:"+port+"/hw-sec/"));
