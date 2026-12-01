import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const fixture=resolve("tests/fixtures/catalogue.synthetic.csv");
async function openFixture(page){
 await page.goto("./");
 await page.locator("#csvFile").setInputFiles(fixture);
 await expect(page.locator("#status")).toContainText("3 records");
}
test("integrated publications list, search and CSV export round-trip",async({page})=>{
 await openFixture(page);
 await expect(page.locator("#records .paper-title-link")).toHaveCount(3);
 await page.locator("#query").fill("Synthetic MTD example");
 await expect(page.locator("#records .paper-title-link")).toHaveCount(1);
 await page.locator("#reset").click();
 await expect(page.locator("#records .paper-title-link")).toHaveCount(3);
 const downloading=page.waitForEvent("download");
 await page.locator("#export").click();
 const download=await downloading;
 const text=await readFile(await download.path(),"utf8");
 const exported=await page.evaluate(s=>Catalogue.parseCSV(s),text);
 const original=await page.evaluate(s=>Catalogue.parseCSV(s),await readFile(fixture,"utf8"));
 expect(exported).toEqual(original);
 await expect(page.locator("#message")).toContainText("CSV download requested");
});
test("integrated workspace applies category and exports accepted state",async({page})=>{
 await openFixture(page);
 await page.getByRole("button",{name:"Synthetic MTD example",exact:true}).click();
 await expect(page.locator("#paperView")).toBeVisible();
 await page.getByRole("combobox",{name:"Category",exact:true}).selectOption("supporting");
 await page.getByRole("button",{name:"Apply category",exact:true}).click();
 await expect(page.locator("#status")).toContainText("Changes not exported");
 await expect(page.locator("#message")).toContainText("Applied to session");
 const downloading=page.waitForEvent("download");
 await page.locator("#export").click();
 const text=await readFile(await (await downloading).path(),"utf8");
 const rows=await page.evaluate(s=>Catalogue.parseCSV(s),text);
 expect(rows.find(r=>r.bib_key==="synthetic_a").category).toBe("supporting");
 expect(rows.find(r=>r.bib_key==="synthetic_a").concepts).toBe("MTD;ISR");
 await page.locator("#backToList").click();
 await expect(page.locator("#records tr").filter({hasText:"Synthetic MTD example"})).toContainText("supporting");
});
test("all six analytics views share filter scope and export statistical JSON",async({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await openFixture(page);
 await page.locator("#analyticsTab").click();
 await expect(page.locator("#analyticsScope")).toContainText("3 publications");
 for(const view of ["overview","trends","classification","correlation","concepts","publications"]){
  const tab=page.locator('[data-analytics-tab="'+view+'"]');
  await tab.click();
  await expect(tab).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("#analyticsScope")).toContainText("3 publications");
 }
 await page.locator("#query").fill("Synthetic MTD example");
 await expect(page.locator("#analyticsScope")).toContainText("1 publications");
 const downloading=page.waitForEvent("download");
 await page.locator("#reportJSON").click();
 const report=JSON.parse(await readFile(await (await downloading).path(),"utf8"));
 expect(report.schema).toBe("analytics-report-v1");expect(report.n).toBe(1);expect(report.view).toBe("publications");
 expect(errors).toEqual([]);
});
