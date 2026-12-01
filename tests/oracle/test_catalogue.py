import tempfile
import unittest
from pathlib import Path
import subprocess
import sys
from catalogue import import_rows, validate, render_bib, parse_bib, render_csv, load_csv, write_atomic, FIELDS, title_similarity

SAMPLE = r"""
@string{conf = "Example Conference"}
@inproceedings{alpha,
  author = {Nguyễn, An and Smith, B.},
  title = {A {RISC-V} Study, with {Nested {Braces}}},
  booktitle = conf,
  year = {2025},
  doi = {10.1234/example},
  month = jan,
  note = {Citation note},
  customfield = {A value}
}
@manual{beta,
  title = {Specification},
  organization = {Example},
  url = {https://example.org/spec}
}
"""


class CatalogueTests(unittest.TestCase):
    def test_roundtrip(self):
        rows = import_rows(SAMPLE)
        rows[0].update(k="K01;K07", c="C04", p="P3;P1", notes="Private", category="core")
        self.assertFalse(validate(rows)[0])
        self.assertEqual(parse_bib(SAMPLE), parse_bib(render_bib(rows)))
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "sample.csv"
            write_atomic(path, render_csv(rows))
            self.assertEqual(load_csv(path), rows)
            with self.assertRaises(ValueError):
                write_atomic(path, "overwrite")

    def test_duplicate_doi(self):
        rows = import_rows(SAMPLE)
        rows[1]["doi"] = "https://doi.org/10.1234/EXAMPLE"
        self.assertTrue(any("duplicate DOI" in e for e in validate(rows)[0]))

    def test_bad_labels(self):
        rows = import_rows(SAMPLE)
        rows[0]["k"] = "K99"
        self.assertTrue(validate(rows)[0])

    def test_empty_guard(self):
        with self.assertRaises(ValueError):
            render_bib([])

    def test_private_fields(self):
        rows = import_rows(SAMPLE)
        rows[0]["notes"] = "private"
        rows[0]["basis"] = "Section III"
        result = parse_bib(render_bib(rows))[0]
        self.assertNotIn("notes", result)
        self.assertNotIn("basis", result)
        self.assertEqual(result["note"], "Citation note")

    def test_reserved_extra(self):
        rows = import_rows(SAMPLE)
        rows[0]["extra_bib_fields"] = '{"title":"overwrite"}'
        self.assertTrue(validate(rows)[0])

    def test_abstract_roundtrip_and_legacy_csv(self):
        import csv
        rows = import_rows('@article{x,title={Example},doi={10.1234/x},abstract={Abstract text}}')
        self.assertEqual(rows[0]["abstract"], "Abstract text")
        self.assertEqual(parse_bib(render_bib(rows))[0]["abstract"], "Abstract text")
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "legacy.csv"
            legacy = [f for f in FIELDS if f not in {"abstract", "publication_tags", "fulltext_url"}]
            row = {k: rows[0][k] for k in legacy}
            row["extra_bib_fields"] = '{"abstract":"Legacy abstract"}'
            with path.open("w", encoding="utf-8", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=legacy)
                writer.writeheader()
                writer.writerow(row)
            self.assertEqual(load_csv(path)[0]["abstract"], "Legacy abstract")

    def test_publication_tags_schema(self):
        import csv
        rows = import_rows(SAMPLE)
        self.assertEqual(len(FIELDS), 37)
        self.assertEqual(rows[0]["publication_tags"], "")
        rows[0]["publication_tags"] = "PUB-01;OLD-VALID"
        self.assertFalse(validate(rows)[0])
        self.assertNotIn("publication_tags", parse_bib(render_bib(rows))[0])
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "test.csv"
            path.write_text(render_csv(rows), encoding="utf-8")
            self.assertEqual(load_csv(path), rows)
            for omitted in ({"publication_tags", "fulltext_url"}, {"publication_tags", "abstract", "fulltext_url"}):
                fields = [f for f in FIELDS if f not in omitted]
                with path.open("w", encoding="utf-8", newline="") as stream:
                    writer = csv.DictWriter(stream, fieldnames=fields, extrasaction="ignore")
                    writer.writeheader()
                    writer.writerows(rows)
                self.assertEqual(load_csv(path)[0]["publication_tags"], "")
        for value in ("PUB-01;PUB-01", "PUB 01", "PUB-01;", ";PUB-01"):
            rows[0]["publication_tags"] = value
            self.assertTrue(any("publication tags" in e for e in validate(rows)[0]))
        with self.assertRaises(ValueError):
            import_rows("@article{x,title={Example},publication_tags={PUB-01}}")

    def test_schema(self):
        path = Path(__file__).resolve().parents[2] / "tests/fixtures/catalogue.synthetic.csv"
        header = path.read_text(encoding="utf-8-sig").splitlines()[0].split(",")
        self.assertIn(header, (FIELDS, FIELDS[:-1], FIELDS[:-2], FIELDS[:-3]))
        load_csv(path)
        self.assertEqual(len(FIELDS), 37)

    def test_fulltext_url_schema_and_private_export(self):
        import csv
        rows = import_rows(SAMPLE)
        self.assertEqual(rows[0]["fulltext_url"], "")
        rows[0]["fulltext_url"] = "https://example.org/synthetic.pdf?download=1#page=2"
        self.assertFalse(validate(rows)[0])
        self.assertNotIn("fulltext_url", parse_bib(render_bib(rows))[0])
        with self.assertRaises(ValueError):
            import_rows("@article{x,title={Example},fulltext_url={https://example.org/p.pdf}}")
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fulltext.csv"
            path.write_text(render_csv(rows), encoding="utf-8")
            self.assertEqual(load_csv(path), rows)
            for omitted in ({"fulltext_url"}, {"fulltext_url", "publication_tags"},
                            {"fulltext_url", "publication_tags", "abstract"}):
                fields = [f for f in FIELDS if f not in omitted]
                with path.open("w", encoding="utf-8", newline="") as stream:
                    writer = csv.DictWriter(stream, fieldnames=fields, extrasaction="ignore")
                    writer.writeheader()
                    writer.writerows(rows)
                loaded = load_csv(path)
                self.assertEqual(loaded[0]["fulltext_url"], "")
                self.assertEqual(loaded[0]["bib_key"], rows[0]["bib_key"])
        for value in ("", "https://example.org/synthetic.pdf",
                      "HTTP://localhost:8080/paper.pdf",
                      "https://drive.google.com/file/d/example/view?usp=sharing",
                      "https://example.org/a%20b.pdf#page=2",
                      "http://127.0.0.1:8080/paper.pdf", "http://[::1]/paper.pdf"):
            rows[0]["fulltext_url"] = value
            self.assertFalse(validate(rows)[0], value)
        for value in ("javascript:alert(1)", "data:application/pdf;base64,AA",
                      "file:///tmp/paper.pdf", "//example.org/p.pdf", "https:///paper.pdf",
                      "https://user:pass@example.org/p.pdf", "https://example.org:65536/p.pdf",
                      "https://example.org/a b.pdf", "https://example.org/\\paper.pdf",
                      " https://example.org/a.pdf", "https://999.1.2.3/a.pdf",
                      "http://127.1/a.pdf", "http://0x7f000001/a.pdf",
                      "https://example..org/a.pdf"):
            rows[0]["fulltext_url"] = value
            self.assertTrue(any("full-text URL" in e for e in validate(rows)[0]), value)
        rows[0].update(fulltext_url="https://example.org/p.pdf", doi="", url="")
        self.assertTrue(any("missing DOI and URL" in e for e in validate(rows)[0]))

    def test_inline_entries_and_case_insensitive_standard_fields(self):
        rows = import_rows('@article{a, Title={A title}, DOI={10.1234/a}} @manual{b, TITLE={B title}, URL={https://example.org}}')
        self.assertEqual([row["title"] for row in rows], ["A title", "B title"])
        self.assertEqual([row["bib_key"] for row in rows], ["a", "b"])

    def test_similarity_uses_same_threshold_model_as_javascript(self):
        self.assertGreaterEqual(title_similarity("a long protected title for this test", "a long protected title for that test"), .93)
        self.assertLess(title_similarity("a long protected title for this test", "a rather different title for the example"), .93)

    def test_citation_roundtrip_preserves_unicode_latex_macros_and_private_fields(self):
        source = r'''@string{venue = "Conf"}
@article{unicode2025,
  author = {Nguyễn, An and Doe, Jane},
  title = {A {RISC-V} Test with {Nested {Braces}} and \LaTeX},
  journal = venue,
  year = {2025},
  doi = {10.1234/unicode},
  customField = {München},
  note = {Citation note}
}'''
        rows = import_rows(source)
        rows[0].update(k="K01", concepts="hardware; Unicode", category="core", evidence="evidence_verified", basis="Section 2", notes="Internal only")
        output = render_bib(rows)
        parsed = parse_bib(output)[0]
        original = parse_bib(source)[0]
        for field in ("ID", "ENTRYTYPE", "author", "title", "journal", "year", "doi", "customField", "note"):
            self.assertEqual(parsed.get(field), original.get(field), field)
        self.assertNotIn("k", parsed)
        self.assertNotIn("concepts", parsed)
        self.assertNotIn("category", parsed)
        self.assertNotIn("evidence", parsed)
        self.assertNotIn("basis", parsed)
        self.assertNotIn("notes", parsed)

    def test_cli_import_validate_generate_roundtrip_in_temporary_directory(self):
        script = Path(__file__).with_name("catalogue.py")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source, csv_path, bib_path = root / "input.bib", root / "catalogue.csv", root / "generated.bib"
            source.write_text(SAMPLE, encoding="utf-8")
            for command in (("import-bib", source, csv_path), ("validate", csv_path), ("generate-bib", csv_path, bib_path)):
                completed = subprocess.run([sys.executable, str(script), command[0], *map(str, command[1:])], capture_output=True, text=True)
                self.assertEqual(completed.returncode, 0, completed.stderr)
            self.assertEqual(parse_bib(source.read_text(encoding="utf-8")), parse_bib(bib_path.read_text(encoding="utf-8")))


if __name__ == "__main__":
    unittest.main()
