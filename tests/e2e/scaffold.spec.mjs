import {test,expect} from "@playwright/test";

test("application loads under GitHub Pages prefix with no data or external requests",async({page})=>{
  const requests=[],errors=[];
  page.on("request",r=>requests.push(r.url()));
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto("./",{waitUntil:"load"});
  await expect(page.getByRole("heading",{name:"Scientific Literature Manager",exact:true})).toBeVisible();
  await expect(page.locator("#status")).toContainText("No CSV loaded");
  await expect(page.locator("#publicationScopeNote")).toContainText("Tag counts");
  expect(errors).toEqual([]);
  expect(requests.some(u=>u.endsWith("/vendor/tabler/tabler.min.css"))).toBeTruthy();
  expect(requests.every(u=>new URL(u).origin==="http://127.0.0.1:8080")).toBeTruthy();
  expect(requests.filter(u=>/\.(csv|bib|pdf)(?:\?|$)/i.test(u))).toEqual([]);
  const storage=await page.evaluate(async()=>({local:localStorage.length,session:sessionStorage.length,db:typeof indexedDB.databases==="function"?(await indexedDB.databases()).length:null}));
  expect(storage.local).toBe(0);expect(storage.session).toBe(0);expect(storage.db).toBe(0);
  await page.reload({waitUntil:"load"});
  await expect(page.locator("#status")).toContainText("No CSV loaded");
  await expect(page.locator("#records")).toContainText("Open a CSV or add a publication to start.");
});
test("static preview exposes vendor assets and denies data and writes",async({request})=>{
  for(const path of ["vendor/echarts/echarts.min.js","vendor/markdown-it/markdown-it.min.js","vendor/katex/katex.min.js","vendor/katex/katex.min.css","vendor/icons/books.svg","build-manifest.json"]){
    expect((await request.get(path)).status(),path).toBe(200);
  }
  for(const path of ["literature-catalogue.csv","tests/fixtures/catalogue.synthetic.csv","package-lock.json","docs/migration/master-plan.md"]){
    expect((await request.get(path)).status(),path).toBe(404);
  }
  expect((await request.put("index.html",{data:"synthetic"})).status()).toBe(405);
  expect((await request.patch("index.html",{data:"synthetic"})).status()).toBe(405);
});
