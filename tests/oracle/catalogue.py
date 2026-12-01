"""Catalogue CSV/BibTeX conversion. Python 3.10+, bibtexparser 1.4.3."""
import argparse
import csv
import io
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.parse import urlsplit

import bibtexparser
from bibtexparser.bparser import BibTexParser
from bibtexparser.bwriter import BibTexWriter
from bibtexparser.bibdatabase import BibDatabase

FIELDS = "bib_key entry_type publication_type author title year journal booktitle doi url volume number pages publisher institution organization editor edition series month type howpublished eprint archiveprefix note extra_bib_fields k c p concepts category notes evidence basis abstract publication_tags fulltext_url".split()
SCI = set("publication_type k c p concepts category notes evidence basis publication_tags fulltext_url".split())
BIB_FIELDS = [f for f in FIELDS if f not in SCI | {"bib_key", "entry_type", "extra_bib_fields"}]
TYPES = set("article book booklet conference inbook incollection inproceedings manual mastersthesis misc phdthesis proceedings techreport unpublished".split())
PUB_TYPES = set("journal conference survey standard specification book preprint technical_report patent workshop_material tool_documentation glossary thesis other".split())
DOMAINS = {"k": {f"K{i:02}" for i in range(1, 13)}, "c": {f"C{i:02}" for i in range(1, 7)}, "p": {f"P{i}" for i in range(1, 6)}}


def normalize_doi(value):
    return re.sub(r"^(?:doi:\s*|https?://(?:dx\.)?doi\.org/)", "", value.strip(), flags=re.I).strip().lower()


def normalized_title(value):
    return "".join(x for x in value.lower() if x.isalnum())


def parse_bib(text):
    parser = BibTexParser(common_strings=True)
    parser.ignore_nonstandard_types = False
    parser.homogenize_fields = False
    parser.interpolate_strings = True
    db = bibtexparser.loads(text, parser=parser)
    # Unsupported structural constructs must not be silently discarded.
    if db.preambles:
        raise ValueError("BibTeX preambles are not supported; review manually")
    # Count entry declarations independently to detect common parser omissions.
    declarations = re.findall(r"(?i)@([a-z]+)\s*[({]", text)
    expected = sum(t.lower() not in {"string", "comment", "preamble"} for t in declarations)
    if expected != len(db.entries):
        raise ValueError(f"BibTeX parse count mismatch: {expected} declarations, {len(db.entries)} parsed")
    if not db.entries:
        raise ValueError("No BibTeX entries parsed")
    return db.entries


def import_rows(text):
    rows = []
    for entry in parse_bib(text):
        row = dict.fromkeys(FIELDS, "")
        row["bib_key"] = entry["ID"]
        row["entry_type"] = entry["ENTRYTYPE"].lower()
        extras = {}
        for key, value in entry.items():
            if key in {"ID", "ENTRYTYPE"}:
                continue
            if not isinstance(value, str):
                raise ValueError(f"Unresolved BibTeX value: {entry['ID']}:{key}")
            field = key.lower()
            if field in BIB_FIELDS:
                row[field] = value
            elif field in SCI or field in FIELDS:
                raise ValueError(f"Reserved field in imported BibTeX: {entry['ID']}:{key}")
            else:
                extras[key] = value
        if extras:
            row["extra_bib_fields"] = json.dumps(extras, ensure_ascii=False, sort_keys=True)
        # Retain exact source DOI on import; canonicalize only for comparison.
        row["evidence"] = "metadata"
        rows.append(row)
    return rows


def load_csv(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        v36 = [f for f in FIELDS if f != "fulltext_url"]
        v35 = [f for f in v36 if f != "publication_tags"]
        legacy = [f for f in v35 if f != "abstract"]
        if reader.fieldnames not in (FIELDS, v36, v35, legacy):
            raise ValueError("CSV header differs from canonical schema")
        old_schema = reader.fieldnames == legacy
        rows = list(reader)
    if any(None in row or any(v is None for v in row.values()) for row in rows):
        raise ValueError("CSV row has incorrect number of fields")
    for row in rows:
        row.setdefault("publication_tags", "")
        row.setdefault("fulltext_url", "")
    if old_schema:
        for row in rows:
            row["abstract"] = ""
            if row["extra_bib_fields"]:
                extra = json.loads(row["extra_bib_fields"])
                if isinstance(extra, dict):
                    keys = [k for k in extra if k.lower() == "abstract"]
                    if len(keys) > 1:
                        raise ValueError("Conflicting abstract fields")
                    if keys:
                        value = extra.pop(keys[0])
                        if not isinstance(value, str):
                            raise ValueError("Invalid abstract")
                        row["abstract"] = value
                        row["extra_bib_fields"] = json.dumps(extra, ensure_ascii=False) if extra else ""
    return rows


def extras_for(row):
    obj = json.loads(row["extra_bib_fields"] or "{}")
    if not isinstance(obj, dict):
        raise ValueError("extra_bib_fields must be a JSON object")
    for key, value in obj.items():
        if (not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_-]*", key)
                or key.lower() in set(FIELDS) | {"id", "entrytype"}
                or not isinstance(value, str)):
            raise ValueError(f"Invalid or reserved extra field: {key}")
    if len({k.lower() for k in obj}) != len(obj):
        raise ValueError("Duplicate extra field names")
    return obj


def valid_fulltext_url(value):
    """Optional absolute HTTP(S) link, without embedded credentials."""
    if value == "":
        return True
    if not isinstance(value, str) or re.search(r"[\s\\\x00-\x1f\x7f]", value):
        return False
    match = re.fullmatch(r"https?://([A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9.])?|\[[0-9A-Fa-f:.]+\])(?::([0-9]{1,5}))?(?:[/?#][^\s\\\x00-\x1f\x7f]*)?", value, re.I | re.ASCII)
    if not match or (match.group(2) is not None and int(match.group(2)) > 65535):
        return False
    # Match the browser's host policy rather than accepting malformed numeric hosts.
    if not match.group(1).startswith("["):
        labels = match.group(1).removesuffix(".").split(".")
        if any(not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", x, re.I | re.ASCII)
               for x in labels):
            return False
        if re.fullmatch(r"(?:[0-9]+|0x[0-9a-f]*)", labels[-1], re.I | re.ASCII):
            if len(labels) != 4 or any(not re.fullmatch(r"0|[1-9][0-9]{0,2}", x)
                                       or int(x) > 255 for x in labels):
                return False
    try:
        url = urlsplit(value)
        return (url.scheme.lower() in {"http", "https"} and bool(url.hostname)
                and url.username is None and url.password is None)
    except ValueError:
        return False


def validate(rows):
    errors, warnings = [], []
    keys, dois, titles = set(), set(), []
    for index, row in enumerate(rows, 2):
        key = row["bib_key"]
        prefix = f"row {index} ({key or '?'})"
        def error(message):
            errors.append(f"{prefix}: {message}")
        def warn(message):
            warnings.append(f"{prefix}: {message}")
        if not re.fullmatch(r"[^\s{},#%\\=\"()]+", key):
            error("invalid or missing bib_key")
        if key.casefold() in keys:
            error("duplicate bib_key")
        keys.add(key.casefold())
        if row["entry_type"] not in TYPES:
            error("unsupported entry_type")
        if not row["title"].strip():
            error("missing title")
        doi = normalize_doi(row["doi"])
        if doi:
            if not re.fullmatch(r"10\.\d{4,9}/\S+", doi):
                error("invalid DOI syntax")
            if doi in dois:
                error("duplicate DOI")
            dois.add(doi)
        elif not row["url"].strip():
            error("missing DOI and URL")
        if not valid_fulltext_url(row.get("fulltext_url", "")):
            error("invalid full-text URL (HTTP/HTTPS only)")
        if row["year"] and not re.fullmatch(r"\d{4}", row["year"]):
            warn("nonstandard publication year; review source")
        if row["publication_type"] and row["publication_type"] not in PUB_TYPES:
            error("invalid publication_type")
        for field, domain in DOMAINS.items():
            values = row[field].split(";") if row[field] else []
            if any(v not in domain for v in values) or len(values) != len(set(values)):
                error(f"invalid or repeated {field} labels")
            if field in {"k", "c"} and values != sorted(values):
                error(f"{field} labels must be sorted")
        tags = row.get("publication_tags", "").split(";") if row.get("publication_tags") else []
        if any(not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", tag) for tag in tags) or len(tags) != len(set(tags)):
            error("invalid or repeated publication tags")
        if row["category"] not in {"", "core", "supporting", "background"}:
            error("invalid category")
        if row["evidence"] not in {"", "metadata", "abstract", "fulltext_reviewed", "evidence_verified"}:
            error("invalid evidence")
        if row["evidence"] == "evidence_verified" and not row["basis"].strip():
            error("evidence_verified requires basis")
        if not any(row[f] for f in DOMAINS):
            warn("unclassified")
        if row["entry_type"] in {"article", "inproceedings", "conference"}:
            venue = "journal" if row["entry_type"] == "article" else "booktitle"
            for f in ("author", "year", venue):
                if not row[f].strip():
                    warn(f"citation metadata incomplete: {f}")
        try:
            extras_for(row)
        except (ValueError, TypeError) as exc:
            error(str(exc))
        title = normalized_title(row["title"])
        if title:
            for previous, other in titles:
                if title == previous or (min(len(title), len(previous)) >= 20 and
                        title_similarity(title, previous) >= .93):
                    warn(f"similar title to {other}; review version/duplicate")
            titles.append((title, key))
    return errors, warnings


def title_similarity(left, right):
    """Normalized Levenshtein similarity, kept in sync with catalogue-core.js."""
    if len(left) < len(right):
        left, right = right, left
    previous = list(range(len(right) + 1))
    for i, char_left in enumerate(left, 1):
        current = [i]
        for j, char_right in enumerate(right, 1):
            current.append(min(current[-1] + 1, previous[j] + 1,
                               previous[j - 1] + (char_left != char_right)))
        previous = current
    return 1 - previous[-1] / max(len(left), len(right), 1)


def require_valid(rows):
    errors, warnings = validate(rows)
    for message in warnings:
        print("WARNING:", message, file=sys.stderr)
    if errors:
        raise ValueError("\n".join(errors))


def render_csv(rows):
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=FIELDS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return stream.getvalue()


def render_bib(rows):
    if not rows:
        raise ValueError("Refusing to generate BibTeX from an empty catalogue")
    db = BibDatabase()
    for row in rows:
        entry = {"ID": row["bib_key"], "ENTRYTYPE": row["entry_type"]}
        entry.update({f: row[f] for f in BIB_FIELDS if row[f] != ""})
        entry.update(extras_for(row))
        db.entries.append(entry)
    writer = BibTexWriter()
    writer.indent = "  "
    writer.order_entries_by = None
    # Braces preserve LaTeX case protection; macros are expanded by the parser.
    writer.common_strings = False
    result = writer.write(db)
    parsed = parse_bib(result)
    if {e["ID"]: e for e in parsed} != {e["ID"]: e for e in db.entries}:
        raise ValueError("Generated BibTeX failed semantic round-trip")
    return result


def write_atomic(path, text, force=False):
    path = Path(path)
    if path.exists() and not force:
        raise ValueError(f"Output exists: {path}; choose a new path or --force")
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="",
                                         dir=path.parent, delete=False) as stream:
            tmp = Path(stream.name)
            stream.write(text)
        os.replace(tmp, path)
    finally:
        if tmp is not None and tmp.exists():
            tmp.unlink()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    sub = cli.add_subparsers(dest="command", required=True)
    imp = sub.add_parser("import-bib")
    imp.add_argument("input", type=Path)
    imp.add_argument("output", type=Path)
    imp.add_argument("--force", action="store_true")
    check = sub.add_parser("validate")
    check.add_argument("input", type=Path)
    gen = sub.add_parser("generate-bib")
    gen.add_argument("input", type=Path)
    gen.add_argument("output", type=Path)
    gen.add_argument("--force", action="store_true")
    args = cli.parse_args()
    try:
        if args.command == "import-bib":
            rows = import_rows(args.input.read_text(encoding="utf-8-sig"))
            require_valid(rows)
            write_atomic(args.output, render_csv(rows), args.force)
        else:
            rows = load_csv(args.input)
            require_valid(rows)
            if args.command == "generate-bib":
                write_atomic(args.output, render_bib(rows), args.force)
        print(f"{args.command}: {len(rows)} records")
        return 0
    except (OSError, ValueError, csv.Error) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
