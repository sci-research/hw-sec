import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const fixture=resolve("tests/fixtures/catalogue.synthetic.csv");
async function openFixture(page){
 await page.goto("./");
 await page.locator("#csvFile").setInputFiles(fixture);
 await expect(page.locator("#status")).toContainText("3 records");
}
async function exportRows(page){
 const waiting=page.waitForEvent("download");
 await page.locator("#export").click();
 const text=await readFile(await (await waiting).path(),"utf8");
 return page.evaluate(s=>Catalogue.parseCSV(s),text);
}
test("CSV paste preview defaults to skip; explicit field apply changes accepted catalogue",async({page})=>{
 await openFixture(page);
 await page.locator("#pasteCsv").click();
 await page.locator("#csvPasteText").fill("bib_key,concepts\nsynthetic_a,MTD;ISR;Synthetic\n");
 await page.locator("#csvPasteForm button[type=submit]").click();
 await expect(page.locator("#csvPreviewDialog")).toBeVisible();
 await expect(page.locator("#applyCsvImport")).toBeDisabled();
 await page.locator("#csvPreviewRows select").selectOption("update");
 const choice=page.getByRole("checkbox",{name:"Apply concepts for row 2",exact:true});
 await choice.check();
 await expect(page.locator("#applyCsvImport")).toBeEnabled();
 await page.locator("#applyCsvImport").click();
 await expect(page.locator("#message")).toContainText("Applied 1 CSV records in memory");
 const rows=await exportRows(page);
 expect(rows.length).toBe(3);
 expect(rows.find(r=>r.bib_key==="synthetic_a").concepts).toBe("MTD;ISR;Synthetic");
 expect(rows.find(r=>r.bib_key==="synthetic_a").category).toBe("core");
});
test("BibTeX paste, review and add to an explicit empty catalogue",async({page})=>{
 await page.goto("./");
 await page.locator("#newCatalogue").click();
 await expect(page.locator("#status")).toContainText("0 records");
 await page.locator("#pasteBib").click();
 await page.locator("#pasteText").fill('@article{synthetic_new, title={Synthetic new paper}, author={Example, A}, year={2024}, journal={Synthetic Journal}, url={https://example.invalid/new}}');
 await page.locator("#pasteForm button[type=submit]").click();
 await page.getByRole("button",{name:"Review & add",exact:true}).click();
 await expect(page.locator("#edit-title")).toHaveValue("Synthetic new paper");
 page.on("dialog",d=>d.accept());
 await page.locator("#editForm button[type=submit]").first().click();
 await expect(page.locator("#importDialog")).toBeVisible();
 await expect(page.locator("#importRows")).toContainText("All records reviewed.");
 await page.locator("#closeImport").click();
 await page.locator("#backToList").click();
 await expect(page.locator("#records .paper-title-link")).toHaveCount(1);
 const rows=await exportRows(page);
 expect(rows[0].bib_key).toBe("synthetic_new");
 expect(rows[0].title).toBe("Synthetic new paper");
});
test("actual analytics SVG and PNG exports contain valid figure data",async({page})=>{
 await openFixture(page);
 await page.locator("#analyticsTab").click();
 const chart=page.locator("#analyticsLineChart");
 await expect(chart.locator("svg").first()).toBeVisible();
 const toolbar=page.locator("#analyticsLine .chart-export-actions").first();
 let waiting=page.waitForEvent("download");
 await toolbar.getByRole("button",{name:"SVG",exact:true}).click();
 const svg=await readFile(await (await waiting).path(),"utf8");
 expect(svg).toContain("<svg");
 expect(svg).toContain("Publication trends");
 waiting=page.waitForEvent("download");
 await toolbar.getByRole("button",{name:"PNG",exact:true}).click();
 const png=await readFile(await (await waiting).path());
 expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
 const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
 expect(width).toBeGreaterThan(0);expect(height).toBeGreaterThan(0);
 await expect(page.locator("#reportStatus")).toContainText("Prepared PNG");
});
test("integrated browser resolves local assets, actual notes math and all analytics tabs",async({page})=>{
 const issues=[],external=[],requests=[];
 page.on("pageerror",e=>issues.push(e.message));
 page.on("request",r=>{requests.push(r.url());if(/^https?:/.test(r.url())&&new URL(r.url()).origin!=="http://127.0.0.1:8080")external.push(r.url());});
 page.on("requestfailed",r=>issues.push(r.url()+": "+r.failure()?.errorText));
 page.on("response",r=>{if(r.status()>=400)issues.push(r.url()+": "+r.status());});
 await openFixture(page);
 await expect(page.locator("#publicationScopeNote")).toContainText("Tag counts");
 const text=await page.evaluate(()=>{
   const r={...Catalogue.blank(),bib_key:"synthetic_math",entry_type:"manual",title:"Synthetic math paper",url:"https://example.invalid/math",notes:Catalogue.noteTemplate({summary:"Synthetic formula $x^2$"})};
   return Catalogue.csv([r]);
 });
 await page.locator("#csvFile").setInputFiles({name:"synthetic-math.csv",mimeType:"text/csv",buffer:Buffer.from(text)});
 await expect(page.locator("#status")).toContainText("1 records");
 await page.getByRole("button",{name:"Synthetic math paper",exact:true}).click();
 await expect(page.locator("#paperView .katex").first()).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 await page.locator("#backToList").click();
 await page.locator("#analyticsTab").click();
 for(const view of ["overview","trends","classification","correlation","concepts","publications"]){
  const tab=page.locator('[data-analytics-tab="'+view+'"]');await tab.click();await expect(tab).toHaveAttribute("aria-pressed","true");
 }
 expect(requests.some(u=>u.endsWith("/config/publication-tags.yaml"))).toBeTruthy();
 expect(requests.some(u=>/\/vendor\/katex\/fonts\/.*\.(woff2?|ttf)$/.test(u))).toBeTruthy();
 expect(external).toEqual([]);expect(issues).toEqual([]);
});
