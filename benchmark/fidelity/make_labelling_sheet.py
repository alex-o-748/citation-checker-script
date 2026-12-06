#!/usr/bin/env python3
"""Footnote Fidelity: build the labelling workbook from sample.json.

    python3 benchmark/fidelity/make_labelling_sheet.py

Writes benchmark/fidelity/labelling_sheet.xlsx with tabs:
  Read me        what to fill in, the scale, an example row
  Labels         all 250 drawn citations, in draw order
  Second labels  the double-labelled subset (every 4th of the first 200)
  Progress       counts and the running estimate, by formula
  Lists          the dropdown values
The estimate uses only the first 200 rows (a prefix of the random order),
weighted by each row's sampling weight (see sampling.js).
"""
import json
import os

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
PREFIX = 200          # rows the estimate is computed on
BATCH = 10            # rows per batch (about 20-30 minutes)
SECOND_EVERY = 4      # every 4th of the first 200 is double-labelled

FONT = "Arial"
F = Font(name=FONT, size=10)
FB = Font(name=FONT, size=10, bold=True)
FH = Font(name=FONT, size=14, bold=True)
FLINK = Font(name=FONT, size=10, color="0A6B45", underline="single")
FILL_GIVEN = PatternFill("solid", fgColor="EEF0F2")
FILL_INPUT = PatternFill("solid", fgColor="FFF2A8")
FILL_INPUT_ROW = PatternFill("solid", fgColor="FFFBE0")
THIN = Border(bottom=Side(style="thin", color="D0D3D8"))
WRAP = Alignment(wrap_text=True, vertical="top")

LISTS = {
    "Access": [
        "Checked",
        "Couldn't access",
        "Accessed, couldn't check",
    ],
    "Level": [
        "1 Supported",
        "2 Supported, minor gap",
        "3 Main point supported, material detail not",
        "4 Not supported",
    ],
    "YesNo": ["Yes", "No"],
    "Action": [
        "Nothing",
        "Reword the text to match the source",
        "Add or replace a source",
        "Tag it",
        "Remove the claim",
        "Other (say in Comment)",
    ],
    "Done": ["Not done", "Done"],
    "OtherSource": ["Yes, found one", "No, searched", "Didn't check"],
}

GIVEN = [
    ("ID", 9), ("Batch", 6), ("In estimate", 10), ("Double-label", 8), ("Article", 24), ("Section", 14),
    ("Footnote", 8), ("Claim (the sentence up to the footnote)", 48),
    ("Paragraph (context)", 60), ("Footnote text", 40), ("Source link", 26),
]
INPUT = [
    ("Labeller", 12, None), ("Access", 16, "Access"), ("Access note", 22, None),
    ("Level", 22, "Level"), ("Contradicts?", 10, "YesNo"),
    ("Unsupported words", 28, None), ("What should be done", 22, "Action"),
    ("Done?", 9, "Done"), ("Diff link", 20, None),
    ("Other reliable source?", 14, "OtherSource"), ("Other source link", 20, None),
    ("Minutes", 8, None), ("Comment", 30, None),
]
WEIGHT_COL = len(GIVEN) + len(INPUT) + 1   # hidden, used by Progress


def col_of(name):
    names = [g[0] for g in GIVEN] + [i[0] for i in INPUT]
    return get_column_letter(names.index(name) + 1)


def write_label_sheet(ws, rows, in_estimate):
    headers = GIVEN + [(n, w) for n, w, _ in INPUT]
    for c, (name, width) in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=c, value=name)
        cell.font = FB
        cell.alignment = WRAP
        cell.fill = FILL_GIVEN if c <= len(GIVEN) else FILL_INPUT
        ws.column_dimensions[get_column_letter(c)].width = width
    w = ws.cell(row=1, column=WEIGHT_COL, value="Weight")
    w.font = FB
    ws.column_dimensions[get_column_letter(WEIGHT_COL)].hidden = True

    for r, e in enumerate(rows, start=2):
        n = e["sample_index"] + 1
        vals = [
            f"FF-{n:03d}",
            (n - 1) // BATCH + 1,
            in_estimate.get(e["sample_index"], ""),
            "Yes" if is_second(n) else "",
            e["article_title"],
            "Lead" if e["section"] == "(lead)" else e["section"],
            f"[{e['citation_number']}]",
            e["claim_sentence"].strip(),
            e.get("paragraph") or e["claim_paragraph"],
            e.get("reference_text") or "",
            e.get("source_url") or "No URL",
        ]
        for c, v in enumerate(vals, start=1):
            cell = ws.cell(row=r, column=c, value=v)
            cell.font = F
            cell.alignment = WRAP
            cell.border = THIN
        art = ws.cell(row=r, column=5)
        art.hyperlink = e["article_url"]
        art.font = FLINK
        if e.get("source_url"):
            src = ws.cell(row=r, column=11)
            src.hyperlink = e["source_url"]
            src.font = FLINK
        for c in range(len(GIVEN) + 1, len(GIVEN) + len(INPUT) + 1):
            cell = ws.cell(row=r, column=c)
            cell.fill = FILL_INPUT_ROW
            cell.font = F
            cell.alignment = WRAP
            cell.border = THIN
        ws.cell(row=r, column=WEIGHT_COL, value=round(e["weight"], 6)).font = F
        if e.get("ineligible_reason"):
            for c in range(1, len(GIVEN) + len(INPUT) + 1):
                ws.cell(row=r, column=c).fill = FILL_GIVEN
            ws.cell(row=r, column=len(GIVEN) + len(INPUT), value="Not labelled: " + e["ineligible_reason"])

    last = len(rows) + 1
    for c, (name, _, listname) in enumerate(INPUT, start=len(GIVEN) + 1):
        if not listname:
            continue
        dv = DataValidation(type="list", formula1=f"=Lists!${chr(64 + list(LISTS).index(listname) + 1)}$2:${chr(64 + list(LISTS).index(listname) + 1)}${len(LISTS[listname]) + 1}", allow_blank=True)
        dv.error = "Pick a value from the list"
        dv.errorTitle = name
        ws.add_data_validation(dv)
        letter = get_column_letter(c)
        dv.add(f"{letter}2:{letter}{last}")
    mins = DataValidation(type="whole", operator="between", formula1="0", formula2="240", allow_blank=True)
    ws.add_data_validation(mins)
    mins.add(f"{col_of('Minutes')}2:{col_of('Minutes')}{last}")

    ws.freeze_panes = "I2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(GIVEN) + len(INPUT))}{last}"


def is_second(n):
    return n <= PREFIX and n % SECOND_EVERY == 0


def write_lists(wb):
    ws = wb.create_sheet("Lists")
    for c, (name, values) in enumerate(LISTS.items(), start=1):
        ws.cell(row=1, column=c, value=name).font = FB
        ws.column_dimensions[get_column_letter(c)].width = 40
        for r, v in enumerate(values, start=2):
            ws.cell(row=r, column=c, value=v).font = F


def estimate_flags(rows):
    """The first PREFIX eligible rows, in draw order, are the estimate."""
    flags, used = {}, 0
    for e in rows:
        if e.get("ineligible_reason"):
            flags[e["sample_index"]] = "No (ineligible)"
        elif used < PREFIX:
            flags[e["sample_index"]] = "Yes"
            used += 1
        else:
            flags[e["sample_index"]] = "Reserve"
    return flags


def write_progress(wb, nrows):
    ws = wb.create_sheet("Progress", 1)
    ws.column_dimensions["A"].width = 58
    ws.column_dimensions["B"].width = 14
    ws.column_dimensions["C"].width = 60
    end = nrows + 1
    inest = f"Labels!${col_of('In estimate')}$2:${col_of('In estimate')}${end}"
    acc = f"Labels!${col_of('Access')}$2:${col_of('Access')}${end}"
    lvl = f"Labels!${col_of('Level')}$2:${col_of('Level')}${end}"
    con = f"Labels!${col_of('Contradicts?')}$2:${col_of('Contradicts?')}${end}"
    wt = f"Labels!${get_column_letter(WEIGHT_COL)}$2:${get_column_letter(WEIGHT_COL)}${end}"
    chk = f'({inest}="Yes")*({acc}="Checked")*({lvl}<>"")'

    def wshare(levels):
        cond = "+".join(f'(LEFT({lvl},1)="{k}")' for k in levels)
        return f"=IFERROR(SUMPRODUCT({chk}*({cond})*{wt})/SUMPRODUCT({chk}*{wt}),\"\")"

    rows = [
        ("Footnote Fidelity, first 200 draws", None, None, FH),
        ("Rows with an access answer", f'=COUNTIFS({inest},"Yes",{acc},"<>")', "of 200", None),
        ("Checked and given a level", f"=SUMPRODUCT({chk})", None, None),
        ("Couldn't access", f'=COUNTIFS({inest},"Yes",{acc},"Couldn\'t access")', "Reported separately, never a failure", None),
        ("Accessed, couldn't check", f'=COUNTIFS({inest},"Yes",{acc},"Accessed, couldn\'t check")', "Reported separately, never a failure", None),
        ("", None, None, None),
        ("Level 1 Supported", f'=SUMPRODUCT({chk}*(LEFT({lvl},1)="1"))', "Count of checked rows", None),
        ("Level 2 Supported, minor gap", f'=SUMPRODUCT({chk}*(LEFT({lvl},1)="2"))', None, None),
        ("Level 3 Main point supported, material detail not", f'=SUMPRODUCT({chk}*(LEFT({lvl},1)="3"))', None, None),
        ("Level 4 Not supported", f'=SUMPRODUCT({chk}*(LEFT({lvl},1)="4"))', None, None),
        ("Source contradicts part of the claim", f'=SUMPRODUCT({chk}*({con}="Yes"))', None, None),
        ("", None, None, None),
        ("Footnote Fidelity (levels 1-2)", wshare("12"), "Headline: nothing material unsupported. Weighted.", FB),
        ("Strict (level 1 only)", wshare("1"), "Weighted", None),
        ("Lenient (levels 1-3)", wshare("123"), "Weighted", None),
    ]
    for r, (label, formula, note, font) in enumerate(rows, start=1):
        a = ws.cell(row=r, column=1, value=label)
        a.font = font or F
        if formula:
            b = ws.cell(row=r, column=2, value=formula)
            b.font = font or F
            if "Fidelity (" in label or label.startswith(("Strict", "Lenient")):
                b.number_format = "0.0%"
        if note:
            ws.cell(row=r, column=3, value=note).font = Font(name=FONT, size=10, color="5D6168")
    n = len(rows) + 2
    ws.cell(row=n, column=1, value=(
        "Weights correct for how the draw picked articles (sampling.js). Only rows with In estimate = Yes "
        "count: the first 200 eligible rows in draw order, so the estimate is a prefix of a random list. "
        "Reserve rows replace draws found ineligible, nothing else."
    )).font = Font(name=FONT, size=10, color="5D6168")
    ws.cell(row=n, column=1).alignment = WRAP
    ws.row_dimensions[n].height = 42


def write_readme(wb, meta):
    ws = wb.active
    ws.title = "Read me"
    ws.column_dimensions["A"].width = 30
    ws.column_dimensions["B"].width = 100
    lines = [
        ("Footnote Fidelity labelling sheet", None, FH),
        ("What this is", "250 English Wikipedia citations drawn at random, one per article "
         f"(seed {meta['seed']}, drawn {meta['started'][:10]}). Label in order. Take a batch of 10 "
         "rows, write your username in Labeller, and work down it.", None),
        ("Which cells to fill", "Yellow columns only, on the Labels tab (and Second labels if you're "
         "asked). Grey columns are the draw and must not change.", None),
        ("The claim", "The sentence up to the footnote. If another footnote sits earlier in the same "
         "sentence, the claim starts after it. The paragraph is there for context only.", None),
        ("Order", "Label rows in order, a batch at a time. In estimate says which rows count: the first 200 "
         "eligible ones. Reserve rows (after FF-200) are labelled only if a row is found ineligible. A row "
         "you think can't be labelled (no claim, not a citation) gets a Comment; don't skip it silently.", None),
        ("Which revision", "Click the article name: it opens the revision that was drawn, at the "
         "footnote. Label against that revision, not today's article.", None),
        ("", None, None),
        ("1 Access", "Checked: you read the source. Couldn't access: paywall, offline, dead link with "
         "no archive. Accessed, couldn't check: no page number in a long book, a language you can't "
         "read, snippet view that doesn't show the passage. Say which in Access note. Spend about "
         "5 minutes trying: the archive link, Google Books search inside, Internet Archive, "
         "The Wikipedia Library, the DOI.", None),
        ("2 Level", "1 Supported: everything in the claim is in the source (paraphrase is fine).\n"
         "2 Supported, minor gap: something small isn't in the source, and you wouldn't tag or "
         "change it.\n3 Main point supported, material detail not: you would tag or fix it. A number, "
         "date, name, quote, attribution, superlative or qualifier is missing or different.\n"
         "4 Not supported: the source doesn't support the main point.", None),
        ("3 Contradicts?", "Yes if the source says something different from any part of the claim, "
         "at level 3 or 4.", None),
        ("4 Unsupported words", "At level 2 or above, copy the words the source doesn't support.", None),
        ("5 What should be done", "At level 2 or above. Pick the fix you think is right.", None),
        ("6 Done? and Diff link", "Optional, and only after you've filled in the label. If you fix the "
         "article, paste the diff. Don't fix a row marked Double-label until both labels are in.", None),
        ("7 Other reliable source?", "Optional, at level 3 or 4: a quick search (about 5 minutes) for "
         "another reliable source that supports the claim.", None),
        ("Minutes", "Roughly how long the row took, including the access attempt.", None),
        ("", None, None),
        ("Example (not a real row)", None, FB),
    ]
    r = 1
    for a, b, font in lines:
        ws.cell(row=r, column=1, value=a).font = font or FB
        if b:
            cell = ws.cell(row=r, column=2, value=b)
            cell.font = F
            cell.alignment = WRAP
        r += 1
    example = [
        ("Claim", "The bridge opened in 1932 and was then the longest in Europe."),
        ("Labeller", "ExampleUser"), ("Access", "Checked"), ("Access note", "Wayback copy"),
        ("Level", "3 Main point supported, material detail not"), ("Contradicts?", "No"),
        ("Unsupported words", "then the longest in Europe"),
        ("What should be done", "Add or replace a source"), ("Done?", "Not done"),
        ("Other reliable source?", "Didn't check"), ("Minutes", 6),
        ("Comment", "Opening year is in the source; the superlative isn't."),
    ]
    for a, b in example:
        ws.cell(row=r, column=1, value=a).font = F
        c = ws.cell(row=r, column=2, value=b)
        c.font = F
        c.fill = FILL_INPUT_ROW if a != "Claim" else FILL_GIVEN
        r += 1


def main():
    with open(os.path.join(HERE, "sample.json"), encoding="utf-8") as f:
        sample = json.load(f)
    rows = sample["entries"]
    wb = Workbook()
    write_readme(wb, sample)
    flags = estimate_flags(rows)
    labels = wb.create_sheet("Labels")
    write_label_sheet(labels, rows, flags)
    second = wb.create_sheet("Second labels")
    write_label_sheet(second, [e for e in rows if is_second(e["sample_index"] + 1)], flags)
    write_progress(wb, len(rows))
    write_lists(wb)
    out = os.path.join(HERE, "labelling_sheet.xlsx")
    wb.save(out)
    print(out)


if __name__ == "__main__":
    main()
