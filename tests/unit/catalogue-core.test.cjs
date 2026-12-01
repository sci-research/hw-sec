"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("src/core/catalogue-core.js", "utf8") + "\nCatalogue;";
const C = vm.runInNewContext(source, { URL });

function record(key, k, c, p, year, category, evidence, concepts) {
  return { ...C.blank(), bib_key: key, entry_type: "article", title: `Title ${key}`,
    doi: `10.1234/${key}`, k, c, p, year, category, evidence, concepts };
}

const corpus = [
  record("a", "K01;K02", "C01", "P1;P2", "2024", "core", "abstract", "X;X"),
  record("b", "K01", "C02", "P2", "2023", "supporting", "metadata", "Y"),
  record("c", "K12", "C06", "P5", "2024", "background", "evidence_verified", ""),
  record("d", "", "", "", "", "", "", ""),
  record("e", "K01", "C01", "P2;P1", "2022", "core", "fulltext_reviewed", "X"),
  record("f", "K02", "C02", "P3", "2022", "supporting", "fulltext_reviewed", "X"),
  record("g", "K03;K04", "C03;C04", "P4;P5", "2021", "background", "metadata", "Z"),
  record("h", "K05", "C05", "P5", "", "", "", ""),
  record("i", "K06", "C06", "P1", "2020", "core", "evidence_verified", ""),
  record("j", "K07", "C01", "P1;P4", "2020", "core", "metadata", ""),
  record("k", "K08", "C02", "P2", "2019", "supporting", "metadata", ""),
  record("l", "K09", "C03", "P3", "2019", "background", "abstract", ""),
  record("m", "K10", "C04", "P4", "2018", "core", "fulltext_reviewed", ""),
  record("n", "K11", "C05", "P5", "2018", "supporting", "fulltext_reviewed", "")
];
const cell = (matrix, x, y) => matrix.values[matrix.xs.indexOf(x)][matrix.ys.indexOf(y)];

test("all K, C, P labels and classification distributions have expected counts", () => {
  assert.equal(C.uniqueRows(corpus).length, 14);
  assert.equal(C.stats(corpus, "k").find(([v]) => v === "K01")[1], 3);
  assert.equal(C.stats(corpus, "c").find(([v]) => v === "C01")[1], 3);
  assert.equal(C.stats(corpus, "p", true).find(([v]) => v === "P1")[1], 3);
  assert.equal(C.stats(corpus, "p", false).find(([v]) => v === "P1")[1], 4);
  assert.equal(C.stats(corpus, "category").find(([v]) => v === "Unassigned")[1], 2);
  assert.equal(C.stats(corpus, "category").find(([v]) => v === "core")[1], 5);
  assert.equal(C.stats(corpus, "evidence").find(([v]) => v === "Unassigned")[1], 2);
  assert.equal(C.stats(corpus, "concepts").find(([v]) => v === "X")[1], 3);
  assert.equal(C.stats(corpus, "year").find(([v]) => v === "Unassigned")[1], 2);
});

test("K×K, K×C, K×P, C×P and K×Year count unique works per cell", () => {
  const kk = C.matrix(corpus, "k", "k");
  const kc = C.matrix(corpus, "k", "c");
  const kp = C.matrix(corpus, "k", "p");
  const cp = C.matrix(corpus, "c", "p");
  const ky = C.matrix(corpus, "k", "year");
  assert.equal(cell(kk, "K01", "K02"), 1);
  assert.equal(cell(kk, "K03", "K04"), 1);
  assert.equal(cell(kc, "K01", "C01"), 2);
  assert.equal(cell(kc, "K02", "C01"), 1);
  assert.equal(cell(kp, "K01", "P1"), 2);
  assert.equal(cell(kp, "K01", "P2"), 3);
  assert.equal(cell(cp, "C01", "P1"), 3);
  assert.equal(cell(cp, "C01", "P2"), 2);
  assert.equal(cell(ky, "K01", "2024"), 1);
  assert.equal(cell(ky, "K05", "Unassigned"), 1);
});

test("duplicate rows do not inflate counts; primary and secondary P remain distinct", () => {
  const duplicate = { ...corpus[0], bib_key: "A" };
  const rows = [...corpus, duplicate];
  assert.equal(C.uniqueRows(rows).length, corpus.length);
  assert.equal(C.stats(rows, "k").find(([v]) => v === "K01")[1], 3);
  assert.equal(C.stats(rows, "p", true).find(([v]) => v === "P1")[1], 3);
  assert.equal(C.stats(rows, "p", false).find(([v]) => v === "P2")[1], 4);
});

test("title similarity is surfaced as a review candidate without treating it as an identity match", () => {
  const incoming = { ...corpus[0], bib_key: "incoming", doi: "10.1234/incoming", title: "A RISC-V method for adaptive runtime protection" };
  const existing = { ...corpus[1], title: "A RISC-V method for adaptive run-time protection" };
  assert.equal(C.matches(incoming, [existing]).length, 0);
  assert.equal(C.similarTitle(incoming.title, existing.title), true);
  assert.ok(C.check(incoming, [existing]).warnings.some(x => x.includes("Similar title")));
});

test("merge retains identity and scientific labels, fills missing citation fields, and reports conflicts", () => {
  const existing = { ...corpus[0], bib_key: "stableKey", doi: "10.1234/stable", title: "Existing title", volume: "", extra_bib_fields: JSON.stringify({ customField: "old" }) };
  const incoming = { ...corpus[1], bib_key: "newKey", doi: "10.1234/stable", title: "Incoming title", volume: "7", extra_bib_fields: JSON.stringify({ customfield: "new", customOther: "value" }) };
  const { record: merged, conflicts } = C.mergeRecords(existing, incoming);
  assert.equal(merged.bib_key, "stableKey");
  assert.equal(merged.title, "Existing title");
  assert.equal(merged.k, existing.k);
  assert.equal(merged.volume, "7");
  assert.deepEqual(JSON.parse(merged.extra_bib_fields), { customField: "old", customOther: "value" });
  assert.ok(conflicts.includes("title"));
  assert.ok(conflicts.includes("extra_bib_fields.customField"));
});

test("CSV, BibTeX parser, validator, and import matching preserve representative data", () => {
  const r = record("unicode", "K01", "C01", "P1;P2", "2025", "core", "metadata", "RISC-V;安全");
  r.title = "A {RISC-V} study with {Nested {Braces}} and \\LaTeX — λ";
  r.author = "Nguyễn, An and Doe, Jane";
  r.extra_bib_fields = JSON.stringify({ customField: "München" });
  r.note = "Citation note";
  assert.equal(C.check(r).errors.length, 0);
  const csv = C.csv([r]);
  const parsed = C.parseCSV(csv)[0];
  assert.equal(JSON.stringify(parsed), JSON.stringify(r));
  const bib = C.parseBib('@string{conf = "Example Conference"}\n@inproceedings{x, title={A {Nested {Title}}}, booktitle=conf, year=2025, customField={München}}');
  assert.equal(bib[0].title, "A {Nested {Title}}");
  assert.equal(bib[0].booktitle, "Example Conference");
  assert.equal(JSON.parse(bib[0].extra_bib_fields).customField, "München");
  assert.equal(C.matches({ ...r, bib_key: "other" }, [r]).length, 1);
  assert.equal(C.matches({ ...r, bib_key: "other", doi: "10.1234/different" }, [r]).length, 0);
});

test("CSV rejects empty files with no schema, malformed rows and unsafe BibTeX fields", () => {
  assert.throws(() => C.parseCSV(""), /header/);
  assert.throws(() => C.parseCSV(C.fields.join(",") + "\nshort\n"), /expected 37 fields/);
  const r = record("bad", "", "", "", "2025", "", "", "");
  r.extra_bib_fields = '{"title":"overwrite"}';
  assert.ok(C.check(r).errors.some(x => x.includes("extra_bib_fields")));
});

test("JavaScript and Python validators share the 37-field schema and decision outcomes", () => {
  const python = fs.readFileSync("tests/oracle/catalogue.py", "utf8");
  const pythonFields = /FIELDS = "([^"]+)"/.exec(python)?.[1].split(" ");
  assert.equal(JSON.stringify(C.fields), JSON.stringify(pythonFields));
  const code = "import json,sys; from catalogue import validate; e,w=validate(json.load(sys.stdin)); print(json.dumps({'errors':e,'warnings':w}))";
  const compare = rows => {
    const py = JSON.parse(execFileSync("python3", ["-c", code], { cwd: "tests/oracle", input: JSON.stringify(rows), encoding: "utf8" }));
    const checks = rows.map((r, i) => C.check(r, rows.filter((_, j) => j !== i)));
    const js = { errors: checks.flatMap(x => x.errors), warnings: checks.flatMap(x => x.warnings) };
    assert.equal(Boolean(js.errors.length), Boolean(py.errors.length));
    assert.equal(Boolean(js.warnings.some(x => /similar title/i.test(x))), Boolean(py.warnings.some(x => /similar title/i.test(x))));
    assert.equal(Boolean(js.warnings.some(x => /unclassified/i.test(x))), Boolean(py.warnings.some(x => /unclassified/i.test(x))));
  };
  const base = record("parity", "K01", "C01", "P1", "2025", "core", "metadata", "concept");
  compare([base]);
  compare([base, { ...base, bib_key: "other" }]);
  compare([{ ...base, k: "K99", evidence: "evidence_verified", basis: "" }]);
  const similar = { ...base, bib_key: "similar", doi: "10.1234/similar", title: "A title sufficiently similar for the parity check" };
  const original = { ...base, title: "A title sufficiently similar for this parity check" };
  compare([original, similar]);
});

test("DOI lookup accepts Crossref metadata and falls back to DataCite", async () => {
  const crossrefResponse = { message: { DOI: "10.1234/crossref", type: "journal-article", title: ["Crossref record"], author: [{ family: "Doe", given: "Jane" }], issued: { "date-parts": [[2025]] }, "container-title": ["Journal"] } };
  const crossref = await C.lookupDOI("doi:10.1234/crossref", async url => {
    if (!url.startsWith("https://api.crossref.org/")) throw Error("No abstract");
    return crossrefResponse;
  });
  assert.equal(crossref.provider, "Crossref");
  assert.equal(crossref.record.title, "Crossref record");
  assert.equal(crossref.record.basis, "Metadata: Crossref DOI lookup");

  const seen = [];
  const datacite = await C.lookupDOI("10.5281/zenodo.12345", async url => {
    seen.push(url);
    if (url.startsWith("https://api.crossref.org/")) throw Error("HTTP 404");
    return { data: { attributes: { doi: "10.5281/zenodo.12345", types: { resourceTypeGeneral: "Dataset" }, titles: [{ title: "DataCite record" }], creators: [{ name: "Research Group" }], publicationYear: 2024, url: "https://example.org/data", publisher: "Repository" } } };
  });
  assert.equal(seen.length, 4);
  assert.equal(datacite.provider, "DataCite");
  assert.equal(datacite.record.title, "DataCite record");
});

test("DOI lookup reports malformed DOI, network failures and DOI not found", async () => {
  let calls = 0;
  await assert.rejects(C.lookupDOI("not a DOI", async () => { calls++; }), /Invalid DOI syntax/);
  assert.equal(calls, 0);
  await assert.rejects(C.lookupDOI("10.1234/missing", async () => { throw Error("Network unavailable"); }), /Crossref: Network unavailable; DataCite: Network unavailable/);
  await assert.rejects(C.lookupDOI("10.1234/missing", async url => url.startsWith("https://api.crossref.org/") ? Promise.reject(Error("HTTP 404")) : Promise.reject(Error("HTTP 404")),), /Crossref: HTTP 404; DataCite: HTTP 404/);
});

test("abstract survives CSV and BibTeX import and legacy schema upgrade", () => {
 const r = C.blank(); r.abstract = "Line one\nLine two";
 assert.equal(C.parseCSV(C.csv([r]))[0].abstract,r.abstract);
 const old = C.fields.filter(k => !["abstract","publication_tags","fulltext_url"].includes(k));
 const legacy = old.join(",")+"\n"+old.map(k=>k==="extra_bib_fields" ? '"{""abstract"":""Legacy text""}"' : '""').join(",")+"\n";
 assert.equal(C.parseCSV(legacy)[0].abstract,"Legacy text");
 assert.equal(C.parseBib("@article{x,title={Title},abstract={Example abstract}}")[0].abstract,"Example abstract");
 assert.equal(C.crossref({abstract:"<jats:p>Test &amp; text</jats:p>"}).abstract,"Test & text");
});

test("metadata success without abstract continues to OpenAlex and preserves evidence", async () => {
 const d="10.1234/example";
 const result=await C.lookupDOI(d,async url=>{
  if(url.includes("crossref"))return {message:{DOI:d,title:["Paper"]}};
  if(url.includes("datacite"))return {data:{attributes:{doi:d,descriptions:[]}}};
  if(url.includes("openalex"))return {doi:"https://doi.org/"+d,abstract_inverted_index:{This:[0],works:[1]}};
  throw Error("Unexpected provider");
 });
 assert.equal(result.record.abstract,"This works");
 assert.equal(result.abstractProvider,"OpenAlex");
 assert.equal(result.record.evidence,"metadata");
 assert.match(result.record.basis,/Abstract source: OpenAlex/);
});
test("retrieval rejects mismatched DOI and falls back to Semantic Scholar",async()=>{
 const d="10.1234/example";
 const result=await C.retrieveAbstract(d,async url=>{
  if(url.includes("crossref"))return {message:{DOI:"10.1234/wrong",abstract:"Wrong"}};
  if(url.includes("semanticscholar"))return {externalIds:{DOI:d},abstract:"Correct"};
  throw Error("HTTP 429");
 });
 assert.equal(result.abstract,"Correct");
 assert.equal(result.provider,"Semantic Scholar");
 assert.equal(result.attempts.length,3);
 assert.equal(C.withAbstractSource("Section 2\nAbstract source: Crossref","OpenAlex"),"Section 2\nAbstract source: OpenAlex");
});
test("pasted BibTeX accepts multiple entries using the shared parser",()=>{
 const rows=C.parseBib("@article{a,title={A},doi={10.1234/a}}\n@article{b,title={B},doi={10.1234/b}}");
 assert.equal(rows.length,2);
 assert.equal(rows[1].bib_key,"b");
});

test("Scopus export header is accepted without dropping citation fields",()=>{
 const source="Scopus\r\nEXPORT DATE: 29 November 2026\r\n\r\n@ARTICLE{Synthetic2025, title={Synthetic example of runtime protection},year={2025},doi={10.1234/synthetic2025},abstract={Example abstract},pages={},author_keywords={RISC-V; Security}}\n@CONFERENCE{Example2022,title={Example},url={https://example.org},journal={Conference proceedings}}";
 const rows=C.parseBib(source);
 assert.equal(rows.length,2);
 assert.equal(rows[0].bib_key,"Synthetic2025");
 assert.equal(rows[0].abstract,"Example abstract");
 assert.equal(JSON.parse(rows[0].extra_bib_fields).author_keywords,"RISC-V; Security");
 assert.equal(rows[1].entry_type,"conference");
 assert.equal(C.parseBib("\uFEFF"+source.replaceAll("\r\n","\n")).length,2);
 assert.throws(()=>C.parseBib("garbage\n"+source),/Unexpected text outside entry/);
});

test("publication sorting keeps missing values last, supports both directions and does not mutate rows",()=>{
 const rows=[
  record("a","K07;K01","C04;C01","P2;P1","2024","supporting","",""),
  record("b","K01","C01","P1","2022","core","",""),
  record("c","K12","C06","P5","2025","background","",""),
  record("d","","","","","","",""),
  record("e","K07","C03","P3","2024","core","","")];
 const order=mode=>C.sortPublications(rows,mode).map(r=>r.bib_key).join(",");
 assert.equal(order("new"),"c,a,e,b,d");
 assert.equal(order("old"),"b,a,e,c,d");
 assert.equal(order("k_asc"),"b,a,e,c,d");
 assert.equal(order("k_desc"),"c,e,a,b,d");
 assert.equal(order("c_asc"),"b,a,e,c,d");
 assert.equal(order("c_desc"),"c,e,a,b,d");
 assert.equal(order("p_asc"),"b,a,e,c,d");
 assert.equal(order("p_desc"),"c,e,a,b,d");
 assert.equal(order("category_asc"),"e,b,a,c,d");
 assert.equal(order("category_desc"),"c,a,e,b,d");
 assert.equal(order("title_desc"),"e,d,c,b,a");
 assert.equal(rows.map(r=>r.bib_key).join(","),"a,b,c,d,e");
 assert.equal(rows[0].k,"K07;K01");
});
test("invalid classification and year values sort last; title and key break ties",()=>{
 const a=record("a","K99","C99","P99","oops","unknown","","");
 const b=record("b","K01","C01","P1","2024","core","","");
 for(const mode of ["new","old","k_asc","k_desc","c_asc","c_desc","p_asc","p_desc","category_asc","category_desc"])assert.equal(C.sortPublications([a,b],mode)[0].bib_key,"b");
 assert.equal(C.sortPublications([{...b,bib_key:"z"},{...b,bib_key:"a"}],"new")[0].bib_key,"a");
});

test("publication tags survive CSV, legacy upgrades, and citation merges",()=>{
 const r={...corpus[0],publication_tags:"PUB-01;PUB-02"};
 assert.equal(C.fields.length,37);assert.equal(C.parseCSV(C.csv([r]))[0].publication_tags,r.publication_tags);
 for(const remove of [["fulltext_url","publication_tags"],["fulltext_url","publication_tags","abstract"]]){const f=C.fields.filter(k=>!remove.includes(k));const csv=f.join(",")+"\n"+f.map(k=>JSON.stringify(r[k])).join(",")+"\n";assert.equal(C.parseCSV(csv)[0].publication_tags,"");}
 assert.equal(C.mergeRecords(r,{...r,publication_tags:"PUB-03"}).record.publication_tags,r.publication_tags);
 assert.equal(C.parseBib("@article{x,title={Example},doi={10.1234/x}}")[0].publication_tags,"");
 assert.throws(()=>C.parseBib("@article{x,title={Example},publication_tags={PUB-01}}"),/Reserved field/);
 for(const v of ["PUB-01;PUB-01","PUB 01","PUB-01;",";PUB-01"])assert.ok(C.check({...r,publication_tags:v}).errors.some(e=>e.includes("publication tags")));
 assert.ok(!C.check({...r,publication_tags:"OLD-VALID"}).errors.some(e=>e.includes("publication tags")));
});

test("publication export preserves citation data and excludes research metadata",()=>{
 const r={...C.blank(),bib_key:"example2026",entry_type:"article",title:"{RISC-V} security",author:"Example, A",year:"2026",journal:"J",doi:"10.1234/example",abstract:"Abstract text",notes:"Private note",publication_tags:"PUB-01;PUB-02",extra_bib_fields:'{"issn":"1234-5678"}'};
 const before=JSON.stringify(r),report=C.publicationExport([r],{scope:"PUB-01"}),bib=C.exportBib([r]),parsed=C.parseBib(bib)[0];
 assert.equal(report.count,1);assert.equal(parsed.title,r.title);assert.equal(parsed.abstract,r.abstract);assert.equal(JSON.parse(parsed.extra_bib_fields).issn,"1234-5678");assert.equal(parsed.publication_tags,"");assert.equal(parsed.notes,"");assert.equal(JSON.stringify(r),before);assert.equal(C.parseCSV(C.csv(report.records))[0].publication_tags,r.publication_tags);
 assert.throws(()=>C.exportBib([]),/No matching/);assert.throws(()=>C.exportBib([r,{...r}]),/Duplicate/);assert.throws(()=>C.exportBib([{...r,title:"Broken {"}]),/./);
});

test("filtered export respects category and publication tag membership",()=>{
 const rows=["core","supporting","core"].map((category,i)=>({...record("filtered"+i,"K07","C01","P1","2026",category,"abstract","MTD"),publication_tags:i===2?"PUB-010":"PUB-01;PUB-02"}));
 const filtered=rows.filter(r=>r.category==="core"&&C.labels(r.publication_tags).includes("PUB-01"));
 assert.equal(C.parseBib(C.exportBib(filtered)).map(r=>r.bib_key).join(","),"filtered0");assert.equal(rows.length,3);assert.ok(C.check({...rows[0],category:"invalid"}).errors.includes("Invalid category"));
});

test("full-text URL is optional, private, validated and preserved across CSV versions",()=>{
 const r={...corpus[0],fulltext_url:"https://example.org/synthetic.pdf?download=1#page=2"};
 assert.equal(C.fields.length,37);
 assert.equal(C.parseCSV(C.csv([r]))[0].fulltext_url,r.fulltext_url);
 assert.equal(C.parseBib(C.exportBib([r]))[0].fulltext_url,"");
 assert.throws(()=>C.parseBib("@article{x,title={Example},fulltext_url={https://example.org/a.pdf}}"),/Reserved field/);
 for(const omitted of [["fulltext_url"],["fulltext_url","publication_tags"],["fulltext_url","publication_tags","abstract"]]){
  const f=C.fields.filter(k=>!omitted.includes(k)),csv=f.join(",")+"\n"+f.map(k=>'"'+String(r[k]??"").replace(/"/g,'""')+'"').join(",")+"\n";
  const old=C.parseCSV(csv)[0];assert.equal(old.fulltext_url,"");assert.equal(old.bib_key,r.bib_key);
 }
 for(const v of ["","https://example.org/synthetic.pdf","HTTP://localhost:8080/paper.pdf","https://drive.google.com/file/d/example/view?usp=sharing","https://example.org/a%20b.pdf#page=2","http://127.0.0.1:8080/paper.pdf","http://[::1]/paper.pdf"]){
  assert.ok(!C.check({...r,fulltext_url:v}).errors.some(e=>e.includes("full-text URL")),v);
 }
 for(const v of ["javascript:alert(1)","data:application/pdf;base64,AA","file:///tmp/paper.pdf","//example.org/p.pdf","https:///paper.pdf","https://user:pass@example.org/p.pdf","https://example.org:65536/p.pdf","https://example.org/a b.pdf","https://example.org/\\paper.pdf"," https://example.org/a.pdf","https://999.1.2.3/a.pdf","http://127.1/a.pdf","http://0x7f000001/a.pdf","https://example..org/a.pdf"]){
  assert.ok(C.check({...r,fulltext_url:v}).errors.some(e=>e.includes("full-text URL")),v);
 }
 assert.equal(C.mergeRecords(r,{...r,fulltext_url:"https://example.org/other.pdf"}).record.fulltext_url,r.fulltext_url);
 assert.ok(C.check({...r,doi:"",url:""}).errors.includes("Missing DOI and URL"));
 assert.equal(C.parseBib("@manual{x,title={Example},url={https://example.org}}")[0].fulltext_url,"");
});
