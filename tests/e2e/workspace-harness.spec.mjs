import {test,expect} from "@playwright/test";
import {resolve} from "node:path";

async function mountHarness(page) {
  await page.goto("about:blank");
  // Test-only isolated module integration. Keep this isolated from the real manager page.
  for(const path of [
    "src/core/catalogue-core.js","src/core/publication-tags.js",
    "node_modules/markdown-it/dist/markdown-it.min.js",
    "node_modules/katex/dist/katex.min.js","src/workspace/notes-renderer.js",
    "src/workspace/paper-workspace.js"
  ]) await page.addScriptTag({path:resolve(path)});
  await page.evaluate(()=>{
    const record={...Catalogue.blank(),bib_key:"synthetic",entry_type:"manual",
      title:"Synthetic workspace",url:"https://example.invalid/paper",
      category:"core",concepts:"MTD",publication_tags:"OLD-VALID",basis:"Old basis",
      notes:Catalogue.noteTemplate({summary:"Old summary",ex_summary:"Old executive",research_problem:"Old problem"})};
    window.harness={record,calls:[],reject:false};
    const w=PaperWorkspace.mount(record,async(field,value,expected)=>{
      harness.calls.push({field,value,expected});
      if(harness.reject)return {error:"Synthetic rejected update"};
      if(record[field]!==expected)return {error:"Stale field"};
      record[field]=value;
      return {};
    });
    harness.w=w;
    const host=document.createElement("div");host.id="workspace-harness";
    for(const f of PaperWorkspace.fields)host.append(w.sections[f]);
    document.body.append(host);
  });
}
test("workspace callback applies one field, preserves other draft, and reports rejection",async({page})=>{
  await mountHarness(page);
  const basis=page.getByRole("textbox",{name:"Evidence basis"});
  await basis.fill("New basis");
  await page.getByRole("combobox",{name:"Category"}).selectOption("supporting");
  await page.getByRole("button",{name:"Apply category",exact:true}).click();
  await expect(page.locator("#workspace-harness")).toContainText("Applied to session — export CSV to keep changes");
  expect(await page.evaluate(()=>({category:harness.record.category,basis:harness.record.basis,pending:harness.w.pending()}))).toEqual({category:"supporting",basis:"Old basis",pending:["basis"]});
  await page.evaluate(()=>{harness.reject=true;});
  await page.getByRole("button",{name:"Apply basis",exact:true}).click();
  await expect(page.locator("#workspace-harness")).toContainText("Synthetic rejected update");
  expect(await page.evaluate(()=>({basis:harness.record.basis,pending:harness.w.pending()}))).toEqual({basis:"Old basis",pending:["basis"]});
  await expect(basis).toHaveValue("New basis");
  await page.evaluate(()=>{harness.reject=false;});
  await page.getByRole("button",{name:"Apply basis",exact:true}).click();
  expect(await page.evaluate(()=>({basis:harness.record.basis,pending:harness.w.pending()}))).toEqual({basis:"New basis",pending:[]});
});
test("structured section apply retains the other section draft and accepted notes",async({page})=>{
  await mountHarness(page);
  const summary=page.locator("details.notes-section").filter({has:page.getByText("A. Summary",{exact:true})});
  const executive=page.locator("details.notes-section").filter({has:page.getByText("B. Executive Summary",{exact:true})});
  await summary.getByRole("button",{name:"Edit",exact:true}).click();
  await summary.getByRole("textbox").fill("New summary");
  await executive.getByRole("button",{name:"Edit",exact:true}).click();
  await executive.getByRole("textbox").fill("Unapplied executive draft");
  await summary.getByRole("button",{name:"Apply section",exact:true}).click();
  const first=await page.evaluate(()=>({summary:Catalogue.noteSummary(harness.record.notes),executive:Catalogue.noteSections(harness.record.notes).find(x=>x.id==="ex_summary").body,pending:harness.w.pending(),calls:harness.calls.length}));
  expect(first).toEqual({summary:"New summary",executive:"Old executive",pending:["notes"],calls:1});
  await expect(executive.getByRole("textbox")).toHaveValue("Unapplied executive draft");
  await executive.getByRole("button",{name:"Apply section",exact:true}).click();
  expect(await page.evaluate(()=>({executive:Catalogue.noteSections(harness.record.notes).find(x=>x.id==="ex_summary").body,pending:harness.w.pending()}))).toEqual({executive:"Unapplied executive draft",pending:[]});
});
test("notes renderer escapes HTML, blocks external image loads and renders safe math",async({page})=>{
  await mountHarness(page);
  const requests=[];page.on("request",r=>requests.push(r.url()));
  await page.evaluate(()=>{
    const n=document.createElement("div");n.id="renderer-probe";document.body.append(n);
    NotesRenderer.render(n,'**Synthetic bold**\n\n<img src="https://example.invalid/raw">\n\n![probe](https://example.invalid/remote.png)\n\n[link](https://example.invalid/page)\n\n$x^2$');
  });
  const n=page.locator("#renderer-probe");
  await expect(n.locator("strong")).toHaveText("Synthetic bold");
  await expect(n.locator("img")).toHaveCount(0);
  await expect(n).toContainText("[Image: probe]");
  await expect(n.locator("a")).toHaveAttribute("rel","noopener noreferrer");
  await expect(n.locator(".katex")).toHaveCount(1);
  expect(requests.filter(u=>u.includes("example.invalid"))).toEqual([]);
});
