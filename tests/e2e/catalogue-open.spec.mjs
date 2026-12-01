import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const fixture=resolve("tests/fixtures/catalogue.synthetic.csv");
const input=(name,text)=>({name,mimeType:"text/csv",buffer:Buffer.from(text)});
const status=page=>page.locator("#status");
async function open(page){
 await page.goto("./");
 await page.locator("#csvFile").setInputFiles(fixture);
 await expect(status(page)).toContainText("catalogue.synthetic.csv · 3 records");
}
async function exported(page){
 const waiting=page.waitForEvent("download");
 await page.locator("#export").click();
 const text=await readFile(await (await waiting).path(),"utf8");
 return page.evaluate(s=>Catalogue.parseCSV(s),text);
}
test("R4.2 cold start and explicit new are distinct; header-only export can reopen",async({page})=>{
 await page.goto("./");
 await expect(status(page)).toContainText("No CSV loaded · 0 records");
 await expect(page.locator("#pasteCsv")).toBeDisabled();
 await expect(page.locator("#export")).toBeDisabled();
 await page.locator("#newCatalogue").click();
 await expect(status(page)).toContainText("New in-memory catalogue · 0 records");
 await expect(page.locator("#pasteCsv")).toBeEnabled();
 page.once("dialog",d=>d.accept());
 const waiting=page.waitForEvent("download");
 await page.locator("#export").click();
 const text=await readFile(await (await waiting).path(),"utf8");
 await page.locator("#csvFile").setInputFiles(input("empty.csv",text));
 await expect(status(page)).toContainText("empty.csv · 0 records");
 await expect(page.locator("#pasteCsv")).toBeEnabled();
});
test("R4.2 malformed CSV preserves accepted records and source",async({page})=>{
 await open(page);
 await page.locator("#csvFile").setInputFiles(input("broken.csv",'bad,header\n"unclosed'));
 await expect(page.locator("#message")).toContainText("Unclosed CSV quote");
 await expect(status(page)).toContainText("catalogue.synthetic.csv · 3 records");
 const rows=await exported(page);
 const expected=await page.evaluate(s=>Catalogue.parseCSV(s),await readFile(fixture,"utf8"));
 expect(rows).toEqual(expected);
});
test("R4.2 dirty replacement cancellation preserves accepted edits; confirmed New clears them",async({page})=>{
 await open(page);
 page.once("dialog",d=>d.accept());
 await page.locator("#records tr").filter({hasText:"Synthetic MTD example"}).getByRole("button",{name:"Remove",exact:true}).click();
 await expect(status(page)).toContainText("Changes not exported · 2 records");
 page.once("dialog",d=>d.dismiss());
 await page.locator("#newCatalogue").click();
 await expect(status(page)).toContainText("Changes not exported · 2 records");
 page.once("dialog",d=>d.accept());
 await page.locator("#newCatalogue").click();
 await expect(status(page)).toHaveText("New in-memory catalogue · 0 records");
});
test("R4.2 valid shape with semantic errors can open but cannot export",async({page})=>{
 await open(page);
 const invalid=await page.evaluate(s=>{const rows=Catalogue.parseCSV(s);rows[0].title="";return Catalogue.csv(rows);},await readFile(fixture,"utf8"));
 await page.locator("#csvFile").setInputFiles(input("needs-correction.csv",invalid));
 await expect(status(page)).toContainText("needs-correction.csv · 3 records");
 await expect(page.locator("#message")).toContainText("validation errors");
 await page.locator("#export").click();
 await expect(page.locator("#message")).toContainText("Cannot export");
});
test("R4.2 newest file selection wins over a delayed read",async({page})=>{
 await open(page);
 const raw=await readFile(fixture,"utf8");
 await page.evaluate(()=>{
  const original=File.prototype.text;
  File.prototype.text=function(){
   if(this.name==="slow.csv")return new Promise(resolve=>{window.finishSlow=async()=>resolve(await original.call(this));});
   return original.call(this);
  };
 });
 await page.locator("#csvFile").setInputFiles(input("slow.csv",raw));
 await expect.poll(()=>page.evaluate(()=>typeof window.finishSlow)).toBe("function");
 await expect(page.locator("#open")).toBeDisabled();
 await page.locator("#csvFile").setInputFiles(input("latest.csv",raw));
 await expect(status(page)).toContainText("latest.csv · 3 records");
 await page.evaluate(async()=>{await window.finishSlow();});
 await expect(page.locator("#open")).toBeEnabled();
 await expect(status(page)).toContainText("latest.csv · 3 records");
});
test("R4.2 browser tabs own independent catalogue instances; reload starts empty",async({page,context})=>{
 await open(page);
 const other=await context.newPage();
 await other.goto(page.url());
 await expect(status(other)).toContainText("No CSV loaded · 0 records");
 await other.locator("#newCatalogue").click();
 await expect(status(other)).toContainText("New in-memory catalogue · 0 records");
 await expect(status(page)).toContainText("catalogue.synthetic.csv · 3 records");
 await page.reload();
 await expect(status(page)).toContainText("No CSV loaded · 0 records");
 await other.close();
});
