# Saved reports: a Verify All report survives leaving the page

> **Status (2026-12-11):** Phase 1 implemented on `claude/adoring-newton-22uic0` (PR #442): `core/saved-reports.js`, `core/report-store.js`, and "Previous reports" in the userscript's main view. [Phase 1](#phase-1-save-the-exported-texts) records the two decisions that differ from this doc's first draft: there is no setting and no Clear button. Phase 2 (the rest of this doc) is proposed, not started.

A Verify All report lives in the sidebar's memory and nothing else. Close the
tab, reload, follow a link in the same tab, or come back after saving an edit,
and the report is gone, along with every model call that made it. The leave-page
prompt (PR #432) protects a run while it is going. Nothing protects a finished
report. Johnjbarton (User talk:Alaexis/AI_Source_Verification, 8 December 2026)
works around this by keeping the report in one tab and fixing the article in
another. This design makes that the default: the report is kept in the browser,
and it can be opened again from the article later.

Fixed before this doc (see the request): saving is automatic, in IndexedDB; never
on the wiki; a report belongs to one revision; Copy report works from a saved
report; the leave-page prompt stays as it is; findings are stored, not source
text; there is no server-side history. This doc does not reopen any of them.

---

## Phase 1: save the exported texts

**Recommendation: build this first.** It fixes what the editor reported (leaving
the page loses the report) for about a third of the work of the full design,
and it blocks none of it.

### What it is

- When a run ends, and after each row while it runs (coalesced as in [When it saves](#when-it-saves)), save the two strings Copy report already produces: `generateWikitextReport()` and `generatePlainTextReport()`. Nothing else from the report.
- The main view gets a **Previous reports** heading, with *Saved in this browser only. Nothing is stored on the wiki.* under it, then one line per saved report: *3 Dec, 14:20 · this revision* over *42 citations checked, 6 flagged*. An interrupted run's line adds *Interrupted*, and its texts are the export of what had finished (the exports already say where a stopped run stopped).
- Each line has the live report's own **Copy report ▾** menu, Wikitext or Plain text, and it does the same thing: puts the text on the clipboard and shows *Report copied to clipboard!*. The same labels, the same control and the same `copyReportToClipboard()` path, given the saved string instead of a freshly generated one.

Rejected: **links that open the text in a new tab.** It would suit the editor who keeps the report beside the article, but *Wikitext* would then copy in the live report and open a tab here, one word doing two things. It is also a viewer to build. The editor can paste the copied text wherever they keep it.

The record is small and has nothing to migrate:

| Field | Notes |
| --- | --- |
| `runId`, `userId`, `wiki`, `pageId`, `title`, `revisionId` | As in [the record](#the-record) |
| `startedAt`, `updatedAt`, `status` | `running` / `complete` / `stopped` / `interrupted`, derived as in [When it saves](#when-it-saves) |
| `counts` | `{ checked, total, flagged }`, for the entry line |
| `uiLang` | The language the texts are in |
| `wikitext`, `plainText` | The two exports, as Copy report would have given them at save time |

### What stays from the full design

Automatic saving in IndexedDB with every call wrapped; the per-run Web Lock for
interrupted runs; retention (one report per revision, 5 revisions per article,
50 reports, 90 days, 20 MB); per-account records; the several-tabs rules. Each
is simpler, since a record is two strings and a few fields.

### Decided at review (2026-12-11): no setting, no Clear button

The owner's call: saving is the tool's default behaviour, with **no setting to
turn it off and no Clear saved reports button**. Retention is what bounds the
store. This reverses [§ Privacy](#privacy)'s setting and button for phase 1. The
trade-off: on a shared computer, the next person using the same browser profile
and account can copy the reports for up to 90 days, and removing them before
then means clearing the wiki's site data in the browser.
`core/report-store.js` keeps `clear()` and its "cleared" marker (tested), so a
button is a small change if editors ask for one.

### As built

- `beginSavedReport()` at the start of Verify All (not for a lead-only or uncited-only run: their exports hold no citations), `scheduleReportSave()` after each row (at most one write every 2 s), `finishSavedReport()` at the end, `pagehide` flushes. A run's writes are chained, so its last one stays.
- Mid-run saves generate the exports as if the run had been interrupted at that row, so the saved text of a run whose page was closed ends *Interrupted after {done} of {total} citations.* The live report's state is restored after each such call.
- An interrupted record is not rewritten: its status is derived when the list is drawn (`deriveSavedStatus()`).
- A store that is missing (a private window) saves nothing silently; one that refuses a write gets one notice per run. A full quota runs retention and retries once.
- Checked on a live enwiki article in Chromium: a saved interrupted run and a finished one both came back after a reload, and Copy report copied the saved text.


### What it removes

- The schema, its versions and migrations: a string never needs migrating. The record still carries `schemaVersion` so phase 2 can tell the two kinds apart.
- Step 0's refactor of the twenty `this.report*` fields into one object.
- The restored and snapshot views, and replaying rows through the renderer.
- Feedback on saved reports, and the guarantee that restoring never logs (nothing is restored).
- The export-parity work: the saved text *is* the export.

### What it gives up

- **The uncited-text, severity and knowledge-check results.** The exports never had them. The lead check's flagged sentences are in, not the covered ones.
- **Filters and sort.** Supported rows are in the text.
- **Feedback** after the editor has read the source, when it is most informed.
- **The later steps.** Re-running changed citations, resuming and re-checking one row need each row's claim, URL and footnote as data. Reports saved as text can't be upgraded to phase 2; they just stay text.
- **Clickable footnotes in the wikitext**, which work only once it is posted on a wiki page. The plain text's revision link and source URLs work.

### Middle option (not recommended for now)

Save the full record of phase 2, but show only the two text links, built from
the record by the export code. It keeps the later steps open from the first
saved report, at the cost of step 0's refactor and the schema, without the
snapshot view, restored mode or feedback. Worth it only if resuming or
re-running changed citations is wanted soon.

### New strings for phase 1

`Previous reports`, `Saved in this browser only. Nothing is stored on the wiki.`,
`{time} · this revision`, `{time} · revision {rev}`, the counts line
(`{checked} citations checked, {flagged} flagged` and its singular and
`{done} of {total}` forms), `Interrupted`, `In progress in another tab`,
`Interrupted after {done} of {total} citation(s)` and
`This report could not be saved in the browser.`, with the same five tables and
register rules. `Copy report`, `Wikitext`,
`Plain text` and `Report copied to clipboard!` already exist; reuse them.

---

## Phase 2: the full saved report

The rest of this doc. It builds on phase 1's storage, setting, retention and
entry line, and replaces the two-strings record with the full one. Phase 1
records stay readable as text links until they age out.

## Decisions

| Question | Recommendation |
| --- | --- |
| What is stored | One record per run: the run's settings, every row as the report showed it, the lead, uncited, severity and knowledge results, and the run's state. No source text, no DOM nodes. `refElement` becomes a `ref` with the footnote anchor (`cite_note-…`) and the section. [Schema](#what-is-stored) |
| Where it is kept | IndexedDB, database `sourceVerifier`, store `reports`, one record per run (key `runId`). Per wiki, because IndexedDB is per origin. Every call wrapped: a failure costs the saved copy, never the live report |
| When it saves | Incrementally: after each row, at most one write per 2 s, plus a write at each phase's end, at the run's end and on `pagehide`. The record says `running`, `complete`, `stopped` or `interrupted` |
| Interrupted runs | A `running` record whose run is no longer alive (its Web Lock is free) opens as **Interrupted**. Shown like a stopped run, with its own wording |
| Schema changes | `schemaVersion` on every record. A pure migration step per version where one is cheap. Otherwise the record is dropped with a one-line notice. A record from a *newer* version is left alone and not shown |
| Entry point | The main view, under Verify All Citations: one line for the latest saved report of this article, and a folded list of older ones. Settings gets the count and **Clear saved reports** |
| How it opens | In the existing report view, rendered by the same methods (`findingHtml()`, the sections, filters, sort). Two modes: **restored** (the same revision is on screen, and every row still matches it) behaves like the live report; **snapshot** (any other case) is read-only, labelled with its revision, and links to that revision |
| Several reports | Keep one report per revision of an article: a finished or stopped run replaces earlier reports *of the same revision*. Keep the 5 newest revisions per article, 50 reports per wiki, 90 days, 20 MB. An interrupted run never replaces a complete one |
| Logging | A saved report is never logged again. Restoring renders from the record and never calls `logVerification()` |
| Feedback | Offered on restored and snapshot views, with the row's original `check_id`. The rating given is stored, so a reopened row shows it as given and doesn't ask twice |
| Privacy | A **Keep reports in this browser** setting, on by default. Off deletes every saved report on this wiki. **Clear saved reports** in settings. Records are tagged with `wgUserId` and only shown to that account |
| Several tabs | Each run writes only its own record (keyed by `runId`), so tabs never overwrite each other. Replacement and clear-out skip any record whose run is alive. A clear in one tab stops the others' saving |
| Later steps | Rows carry what a re-check needs (claim, URL, page number, footnote text, anchor, prompt versions). Records are updated in place by row id, not appended as a blob. Resume, re-check one row and re-run changed citations can all be built on this record |
| Code | Pure logic in a new `core/saved-report.js` (serialize, revive, migrate, retention, interrupted). The IndexedDB adapter in `core/report-store.js`, with `indexedDB` injected. Both in `CORE_ORDER`. `main.js` gathers the twenty `this.report*` fields into one `this.report` object first, so the exports and the renderer read the same thing live or restored |

The one decision I'd flag for the owner is the **restored** mode
([§ Same revision](#same-revision-as-the-page-on-screen)). Decision 3 says a
report is never laid back over a page that has changed. Restored mode lays it
back only over a page that has *not* changed, and only after checking each row.
It keeps claim highlighting and Edit section for the most common case: the
editor reloads, or comes back without saving an edit. If the owner wants the
simpler rule (always a snapshot), the design works without it, and restored mode
can be dropped with no other change.

---

## What the owner would see

### The entry point (main view)

Today, after a report the main view shows **Back to Report** beside Verify All
Citations, and only for this page view. With this design the line below appears
whenever a saved report exists for this article, including after a reload:

```
┌──────────────────────────────────────────────────────┐
│  [ Verify All Citations ]                            │
│                                                      │
│  Saved report · 3 Dec, 14:20 · this revision         │
│  42 citations checked, 6 flagged          [ Open ]   │
│                                                      │
│  ▸ Earlier reports (2)                               │
└──────────────────────────────────────────────────────┘
```

For a report of an earlier revision, the line names it:

```
│  Saved report · 1 Dec, 09:05 · revision 1268803311   │
│  (the article has been edited since)                 │
│  38 of 42 citations checked, 5 flagged · Interrupted │
│                                            [ Open ]  │
```

Opened, *Earlier reports* lists one line per saved report, newest first, each
with the same three facts (time, revision, counts) and its own Open link. The
current page view's own report, while open, is the live report, and the line
reads **Back to Report** as now.

### The snapshot view

The report view as it is today, with three differences: the bar, the banner
line under it, and the links inside a row's details.

```
┌──────────────────────────────────────────────────────┐
│ ‹ Back                                Copy report ▾  │  ← bar: no Stop, no run
├──────────────────────────────────────────────────────┤
│ Saved report of revision 1268803311 (1 Dec, 09:05).  │
│ The article has changed since: links open that       │
│ revision, not the current page.                      │
├──────────────────────────────────────────────────────┤
│ ▸ Lead vs body               2 of 9 not covered      │
│ ▾ Citations                  42 citations checked    │
│   ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬           │
│   ● 30 supported  ● 4 partial  ● 2 not supported ... │
│   Sort: Article order · Most serious first           │
│                                                      │
│ ┃ [7]  Not supported · Omission · Key fact missing   │
│ ┃ The bridge opened in 1932 and carried …            │
│ ┃ The source dates the opening to 1931 and …         │
│                                                      │
│ ┃ [12] Partial                                       │
│ ┃ …                                                  │
│                                                      │
│ Revision 1268803311 · 41,200 input + 3,100 output    │
│ tokens · 6m 12s · Saved 1 Dec, 09:11                 │
└──────────────────────────────────────────────────────┘
```

A row opened in a snapshot:

```
┃ [7]  Not supported · Omission
┃ The bridge opened in 1932 and carried six lanes of traffic …
┃ The source dates the opening to 1931 and mentions no lanes …
┃   “opened to traffic on 4 May 1931”                    ← quote, as now
┃   ⚠ Source is long, only partially checked.           ← caveats, as now
┃   See it in revision 1268803311 · nytimes.com         ← links
┃   Was this right?  ✓ Yes  ✕ No  Comment              ← feedback, same check_id
```

**See it in revision …** replaces *Edit section* and opens
`Special:PermanentLink/<rev>#cite_note-…` in a new tab. Clicking the row's head
doesn't scroll the article (the article on screen is another revision).

An interrupted report's citation section reads *Interrupted after 38 of 42
citations*, and the lead's or uncited text's section reads *not checked
(stopped)* when its phase hadn't finished, as a stopped run does now.

### The restored view

Identical to the live report after a finished run: Edit section, row-opens
scroll and highlight the claim. The banner line is shorter:

```
│ Saved report of this revision (3 Dec, 14:20).        │
```

---

## What is stored

One record per run. Field names are the stored names. "As shown" means the
value the live report displayed, stored rather than re-derived on load, so a
later release can't change what an old report says (for example,
`quoteDisplay` and `leadDemoted` are stored, not recomputed from `sourceQuote`
and the verdict).

### The record

| Field | Type | Notes |
| --- | --- | --- |
| `runId` | string | Primary key. `newCheckId()`-style random id, minted at run start |
| `schemaVersion` | int | 1 |
| `userId` | int \| null | `wgUserId`. Only this account's reports are listed |
| `wiki` | string | `wgDBname` (`enwiki`). The origin decides the store; this is for display and for any later cross-wiki use |
| `pageId` | int | `wgArticleId`. The article's key: survives renames |
| `title` | string | `wgPageName` at run time, for links and the plain-text export |
| `displayTitle` | string | `wgTitle`, for the exports' heading |
| `revisionId` | int \| null | `getArticleRevisionId()`, as now |
| `startedAt` / `updatedAt` / `finishedAt` | ms epoch | `finishedAt` null until the run ends |
| `status` | `running` \| `complete` \| `stopped` \| `interrupted` | `interrupted` is only ever *derived* on load and then written back (see [When it saves](#when-it-saves)) |
| `stopped` | `{ done, total }` \| null | Today's `reportStopped`. Set for `stopped`, and for `interrupted` on load |
| `durationMs` | int | `reportDurationMs`; for a running record, the time so far |
| `tokens` | `{ input, output }` | `reportTokenUsage` |
| `settings` | object | Below |
| `versions` | object | `{ prompt, lead, uncited, severity, knowledge }`: `PROMPT_VERSION`, `LEAD_PROMPT_VERSION` … at run time. Needed to tell whether a later re-run is comparable |
| `plan` | `{ citations, groups }` | How many citations and adjacent groups the run set out to check. Resume needs it; the interrupted status line uses it |
| `rows` | array | Every per-citation result, in document order. [Rows](#rows) |
| `groups` | array | Collective group verdicts, today's `reportGroupResults` values. [Groups](#adjacent-citation-groups) |
| `lead` | object \| null | [Lead check](#lead-check) |
| `uncited` | object \| null | [Uncited text](#uncited-text) |
| `feedback` | `{ [checkId]: { rating, correctedVerdict } }` | What the editor answered on this report, so a reopened row doesn't ask twice |
| `bytes` | int | Size of the record's JSON at last write. Retention reads it rather than serializing every record |

### `settings`

The run's settings, snapshotted at run start the way `reportSeverity` already is.
The exports and the renderer read these, never the current settings.

| Field | From |
| --- | --- |
| `provider` | `{ id, name, model }`: `reportProvider` plus its name and model **at run time**. Today the exports look the model up in the current `PROVIDERS` table at copy time; a saved report must not change its model line when a release bumps a model (see [Exports](#exports-what-they-read)) |
| `claimScope` | `paragraph` \| `sentence` |
| `mode` | `full` \| `leadOnly` \| `uncitedOnly` (`reportLeadOnly`, `reportUncitedOnly`) |
| `lead` / `uncited` / `severity` / `knowledge` | booleans: which checks this run ran (`reportLead !== null`, `reportUncited !== null`, `reportSeverity`, `reportKnowledge`) |
| `uncitedModel` | `{ provider, model, name }` from `reportUncited.model`, or null |
| `uiLang` | `this.lang` at run time. The rows' tool-written comments (“No URL found in reference”) are in this language |

The filters and the sort order are *not* stored: they are the viewer's
preference (`verifier_report_filters`, `verifier_report_sort`) and apply to a
saved report as to a live one.

### Rows

One object per entry of today's `reportResults`, for every row type. The
columns marked *all* are on every row.

| Field | Rows | Notes |
| --- | --- | --- |
| `rowId` | all | Stable within the record (`r0`, `r1` …, assigned in order). What a later re-check replaces |
| `citationNumber` | all | As shown: `3`, `a`, `12` |
| `ref` | all | Replaces `refElement`. `{ anchor, href, section, sectionAnchor }`: `anchor` is the footnote id from the marker's `href` (`cite_note-Smith2020-3`, which is what `generateWikitextReport()`'s `linkNum()` already reads off the DOM node); `href` the marker's own `href`; `section` and `sectionAnchor` from `findSection()` at run time. Null fields where the marker had none |
| `claimText` | all | |
| `url` | all | Null when none was found |
| `pageNum` | all | Null unless the reference names a page. Re-check needs it |
| `citationText` | all | The footnote as the article showed it (`referenceText`), what v3+ prompts are given. Short; re-check needs it |
| `verdict` | all | `SUPPORTED`, `PARTIALLY SUPPORTED`, `NOT SUPPORTED`, `SOURCE UNAVAILABLE`, `SKIPPED`, `ERROR` |
| `support_score`, `reason_type`, `comments` | all | As now. A skipped row's `reason_type` is `claim_too_short`; an error row's `comments` is the error message |
| `sourceQuote`, `quoteDisplay`, `quoteVerified`, `quoteStatus` | model rows | As now. Only `quoteDisplay` is ever rendered or exported |
| `truncated` | all | |
| `checkId` | logged rows | Null on skipped, error and no-URL rows, as now |
| `providerName`, `model` | all | Already snapshotted per row |
| `groupId`, `groupSize`, `groupIndex`, `groupCitationNumbers` | all | As now; `groupSize` 1 for a solo citation |
| `inLead`, `leadDemoted` | all | `leadDemoted` as shown: a set-aside lead citation is a row like any other, flagged |
| `severity` | ranked rows | `{ tier, subclaims, error, unreadSources }`, as `unit.severity` is now |
| `knowledge` | checked rows | `{ outcome, confidence, comment, excerpt, excerptStatus, error }`, as `unit.knowledge` is now |

So every row type is one shape:

- **Solo citation:** `groupSize` 1.
- **Member of an adjacent group:** `groupSize` > 1, `groupId` shared; its collective verdict is in `groups`.
- **Skipped:** `verdict: 'SKIPPED'`, no `checkId`.
- **Error:** `verdict: 'ERROR'`, no `checkId`.
- **Set-aside lead citation:** `leadDemoted: true`. It is drawn in the lead section, as now.

### Adjacent-citation groups

One entry per `reportGroupResults` value:

- **A verdict:** the collective result as now (`isGroup`, `groupId`, `groupSize`, `citationNumber` joined, `claimText`, `verdict`, `support_score`, `reason_type`, `comments`, the four quote fields, `truncated`, `checkId`, `providerName`, `model`, `inLead`, `leadDemoted`, `severity`, `knowledge`), with `ref` in place of `refElement`, and `members: [{ citationNumber, url, ref }]` in place of the members' DOM nodes. `memberUrls` is dropped; it is `members`' URLs.
- **Skipped:** `{ groupId, skipped: true }`, as now.
- **Pending:** no entry. That only happens in an interrupted record, and `mergeReportUnits()` already leaves a pending group out of the counts. The snapshot draws its member rows under a head reading *not checked (stopped)*.

### Lead check

`reportLead` minus what can't or needn't be stored:

| Field | Notes |
| --- | --- |
| `state` | `done` \| `stopped` (a `pending` or `running` state is written as `stopped` on load, as finalize does now) |
| `sentences` | `[{ index, paragraphIndex, text, section }]`. Not `block` (a DOM node). Kept whole: the export reports `results.length` of `sentences.length`, and the section lists covered sentences |
| `results` | The lead check's per-sentence results as `renderReportLead()` reads them: `{ index, text, outcome, verdict, section, quoteText, comments }` |
| `bodyTruncated` | As now |

`body` (the article body's text, sent with every call) is **not** stored: it is
the lead check's source text, and decision 6 applies to it as to any source.

### Uncited text

`reportUncited` minus DOM nodes:

| Field | Notes |
| --- | --- |
| `state` | As the lead's |
| `sentences` | `[{ index, paragraphIndex, text, sectionTitle }]`: the folded "Sentences checked" list |
| `findings` | `[{ index, text, comments, confidence, excerpt, excerptStatus, sectionTitle }]` |
| `unchecked` | As now (indices of sentences whose call failed) |
| `stats`, `total`, `capped`, `usesLead`, `readError`, `done`, `calls`, `failedCalls`, `dropped` | The counts `uncitedCountsText()` and `uncitedStatusText()` read |

`paragraphs` (DOM blocks) and `opening` (article text sent to the model) are not
stored.

### Size

A row is about 1–2 KB (claim, comment, quote, footnote text). A 300-citation
article with the lead and uncited checks on comes to well under 1 MB. The 20 MB
cap holds dozens of large reports.

---

## Exports: what they read

PR #441 has merged (`e74e9f1`). After it, the two exports read:

| Read | By | Saved report needs |
| --- | --- | --- |
| `getCountedReportUnits()` → `reportResults`, `reportGroupResults`, each unit's `leadDemoted` | both | `rows`, `groups` |
| Unit fields: `verdict`, `reason_type`, `comments`, `quoteDisplay`, `truncated`, `isGroup`, `members[].citationNumber/url`, `citationNumber`, `url`, `groupSize`, `groupCitationNumbers`, `claimText` | both | stored |
| `refElement.getAttribute('href')` (and each member's), for the `PermanentLink#cite_note-…` link | wikitext | `ref.href` |
| `reportRevisionId` | both | `revisionId` |
| `reportStopped` (`{ done, total }`) | both, via `reportSummaryLines()` | `stopped` |
| `reportLead`: `state`, `results[].outcome/text/quoteText/comments`, `sentences.length`; and `getReportUnits()`'s `leadDemoted` count | both, via `leadReportLines()` | `lead`, `rows`, `groups` |
| `reportProvider` → `this.providers[id].name` and `.model` **from the current table** | wikitext (model), plain text (name) | `settings.provider` |
| `reportTokenUsage` | both | `tokens` |
| `mw.config` `wgTitle` | plain text | `displayTitle` |
| `getRevisionPermalinkUrl()` → `wgServer`, `wgScript`, **`wgPageName`** | plain text | `title` (the article may have been renamed) |
| `this.t()`, `this.lang` | both | the viewer's language, as now |

The uncited check, severity and knowledge results are not in the exports, and
this design doesn't add them.

To make the two outputs the same by construction, the exports take the report
as an argument (`generateWikitextReport(report)`) and read only the fields
above from it. The live report passes `this.report`; a saved one passes the
revived record. The provider line then reads `settings.provider.model` rather
than the current table. That changes the live export only in the case where a
model id was bumped mid-session, where it is a fix.

The one difference between a live and a saved export is the wikitext's
`~~~~~`, which the wiki dates when the text is posted, either way.

---

## When it saves

- **The record is created** at run start, after the confirmation, with `status: 'running'`, the settings and the plan.
- **It is updated** after each row, collective verdict, lead chunk, uncited chunk, severity and knowledge result, coalesced to at most one write per 2 s. A write puts the whole record (one `put`), which keeps the adapter simple; a record is small enough.
- **It is written at once** at the end of each phase, when the run ends (`complete` or `stopped`, with `finishedAt` and `durationMs`), and on `pagehide`. A `pagehide` write isn't guaranteed to finish, so at worst the last 2 s of rows are lost.
- **Interrupted:** a run holds a Web Lock (`navigator.locks.request('sv-run-<runId>')`) for as long as it goes. The browser releases it when the tab goes. A record still `running` whose lock is free belongs to a run that is gone, and is marked `interrupted` (and its `stopped` set to `{ done: rows.length, total: plan.citations }`) the first time a tab sees it. Where Web Locks is missing, a record whose `updatedAt` is over 10 minutes old counts as gone. That covers the longest retry back-off with room to spare.

An interrupted report shows what it has. Rows that finished are there.
Groups whose combined check hadn't run show *not checked (stopped)*. The lead and
uncited sections say *not checked (stopped)* as a stopped run's do now. Severity and the knowledge check only
run after every verdict, so an interrupted run has some ranked rows or none,
and the sort control is shown only when every flagged row is ranked.

New strings: *Interrupted after {done} of {total} citations* (section status and
exports), *Interrupted* (entry line).

Rejected: **saving only when the run ends.** It loses the rows of exactly the
run that most needs saving: the one the editor left in the middle of.
**A write per row with no coalescing** is harmless for a 40-citation article but
puts a 1 MB record a few hundred times for a large one.

---

## Where saved reports are found, and how they open

**Found** from the article they belong to, matched by `pageId`, in the main view
([mock-up](#the-entry-point-main-view)). The latest report gets a line with
Open; the rest are under *Earlier reports*. Settings shows how many reports are
kept on this wiki, beside **Clear saved reports**.

The sidebar does not open by itself, and the report view does not open by
itself, because a reload shouldn't take over the sidebar. If the sidebar is open
and was showing the report when the page was left, it is fair to ask whether it
should come back there; I'd leave that for after the first version.

Rejected: **a list of every article's reports** (across the wiki, in settings).
It is a natural next step and the record has what it needs (`title`). But the
problem to solve is getting back to *this* article's report, and the list needs
its own view.

**Opening** sets `this.report` from the revived record and renders it through
the same methods a run uses, in the order a run calls them:
`resetReportLead()` and `resetReportUncited()`; for each row,
`renderReportCard()`; for each group, `renderGroupCollectiveResult()` or
`hideGroupCollectiveSlot()`; then `renderReportSeverity()` and
`renderReportKnowledge()` for each ranked unit, `renderReportLead()`,
`renderReportUncited()`, `applyReportSort()`, `renderReportSummary()` and
`renderReportBar()`. There is no second renderer. The filters, the chips, the
sort and the one-row-open rule work as they do now, because they are the same
code over the same DOM.

What differs in a snapshot comes from two places:

- **No DOM node behind a row.** `attachRefScrollHandler()` and the lead and uncited scroll handlers already do nothing without a node, or when it isn't connected. In a snapshot they get none.
- **`this.report.view`** is `live`, `restored` or `snapshot`. `appendFindingLinks()` makes *See it in revision …* instead of *Edit section* for `snapshot`. `renderReportBar()` shows the banner line and hides Stop. `feedbackContextFor()` reads the record's revision.

---

## Same revision as the page on screen

**Recommendation: restore it as the live report when it still matches, and
fall back to the snapshot otherwise. The whole report gets one mode or the
other, never a mix.**

A saved report opens as **restored** when all of these hold:

1. `report.revisionId === wgRevisionId`.
2. The report is `complete` or `stopped` (an interrupted one can be restored too; it simply has fewer rows).
3. Every row's `ref.anchor` is found in the page, and the claim `collectAllCitations()` reads at that marker, under the report's `claimScope`, equals the row's `claimText`.

Then each row gets its `refElement` back, and the lead and uncited sentences get
their blocks back by `paragraphIndex`, checked by text the same way. Everything
works as in a live report: highlighting, Edit section (which already finds the
heading in the latest revision via `currentSectionNumber()`).

Condition 3 is the guard against what decision 3 is about. The same revision
can render differently later (a template changed, a footnote renumbered). If any
row fails the check, the report opens as a snapshot, with no row laid over text
it doesn't describe.

Rejected: **always a snapshot.** Simpler, and safe. But the most common return
is a reload or a return without saving an edit, onto the same revision, and a
snapshot there loses Edit section and the highlight for no reason.
**Restoring row by row** (re-attach the rows that match, snapshot the rest)
makes a report whose rows behave differently with nothing on screen to say why.

---

## Several reports for one article

**One report per revision. Keep the five newest revisions per article.**

- A run that ends `complete` or `stopped` deletes earlier reports **of the same revision of the same article**, unless their run is alive. A re-run on the same revision with other settings (another provider, the lead check on) replaces the first; keeping both would make the entry line ask the editor to choose between two reports of one page. The settings are in the record, so a later "keep both" is a small change if editors ask.
- **An interrupted run never replaces anything.** If the editor re-runs, then closes the tab halfway, the earlier complete report is still there, and the interrupted one sits beside it as the latest until a run finishes.
- Reports of **earlier revisions** are kept: they say what was wrong before the edits, which is what an editor working through a report needs to compare against.

**Retention**, applied after every run ends and when the entry line is drawn:

| Limit | Value | Why |
| --- | --- | --- |
| Revisions per article | 5 newest | Enough for a fix-and-recheck cycle |
| Reports per wiki | 50 newest (by `updatedAt`) | Bounds the list and the clear-out cost |
| Age | 90 days | An older report of a live article is a curiosity, not a work list |
| Size | 20 MB per wiki, by `bytes` | Browsers allow far more; this keeps us a polite neighbour on a shared origin |

Oldest goes first. A record whose run is alive is never evicted. If a write
fails with `QuotaExceededError`, the clear-out runs once and the write is tried
again; if it fails again, saving stops for this run, with one quiet notice
(*This report could not be saved in the browser.*), and the live report is
unaffected.

---

## Feedback and logging

**Logging.** A saved report is rendered from its record. Nothing on that path
calls `logVerification()`; a test stubs it to throw and opens a saved report
of every row type.

**Feedback is offered** on restored and snapshot views alike, keyed on the
row's original `checkId`. Rating a verdict later, after reading the source, is
when feedback is most informed; withholding it on a snapshot would throw that
away. Two changes make it correct:

- `feedbackContextFor()` takes the revision (and `revisionUrl`) from the report, not `getArticleRevisionId()`. Today it reads the page on screen, which in a snapshot is a different revision, and that would put the wrong revision into the talk-page comment's preload.
- The rating and corrected verdict are stored in the record's `feedback` map when sent. A reopened row shows the choice as made (*Thanks — recorded.*), with the buttons disabled, as they are now after a click. Without this, every reopening invites a second rating of the same check, and the `feedback` table has no unique key to stop it.

Rows without a `checkId` (skipped, error) get no controls, as now.

---

## Privacy

- **Setting: Keep reports in this browser, on by default.** Decision 1 means saving is the default; a setting that started off would protect nobody. The note under it says where they are kept and for how long. **Turning it off deletes every saved report on this wiki** and stops saving. A setting that stops saving but keeps old reports would leave the reports on the shared computer that the editor meant to remove.
- **Clear saved reports (N)** in settings, with a confirmation. It removes every report on this wiki for this account.
- **Per account.** Records carry `wgUserId`; only the logged-in account's reports are listed or cleared. It doesn't stop a determined person on the same browser profile, who can read IndexedDB directly. It does stop the tool from showing one account's reports to another account that uses the script on the same computer.
- **Per wiki.** IndexedDB is per origin, so en.wikipedia's reports are not visible from fr.wikipedia, and Clear works one wiki at a time. The note under the button says so.
- Nothing in a record is more private than what the live report showed: claims, comments and quotes from public pages and public sources. The record holds no API key, no client id, and no source text.

---

## Several tabs

- **Each run writes only its own record**, keyed by `runId`. Two tabs running on one article, or on two articles, never write the same record.
- **Replacement and retention skip any record whose run is alive** (its Web Lock is held). Two runs finishing on the same revision: the later one to finish deletes the earlier one's record. That's the "one per revision" rule, applied in order.
- **Clear wins.** Clear writes a `clearedAt` time to a small `meta` store. A running tab reads it in the same transaction as each write, and stops saving (and deletes its own record) when `clearedAt` is later than its `startedAt`. Without that, a run in another tab would put its record back a second after the editor cleared everything.
- **Another tab's running report** is listed with *In progress in another tab* and opens as a snapshot of what it has so far. It is not refreshed live; reopening shows more.
- IndexedDB upgrades (a new store or index in a later release) fire `versionchange` in other tabs; the adapter closes its connection on it, so an old tab never blocks an upgrade. The old tab then stops saving, and its live report is unaffected.

---

## Schema versioning

**Migrate when it's cheap; otherwise discard with a notice. Never touch a record
from a newer version.**

- `schemaVersion` is per record. The IndexedDB database version is separate and changes only for stores and indexes.
- On load, `migrateSavedReport(record)` applies one pure step per version (`1 → 2`, `2 → 3`). A step is written when the change is additive or a rename. A change that a step can't express (a field whose meaning changed) gets no step; records below it are deleted, and the entry line says once: *A saved report from an older version of the tool could not be opened.*
- A record with a **higher** `schemaVersion` than this code knows came from a newer tab or another device's newer cache. It is not shown, not migrated and not deleted (retention skips it too), so a downgrade or an old tab never destroys it.
- Rendering tolerates missing optional fields (a row with no `severity` simply isn't ranked). Most additions need no version bump at all. The bump is for changes the renderer couldn't read.

Rejected: **always discard.** Reports are worth keeping across the many small
releases that add a field. **Always migrate.** Some changes can't be migrated
honestly (a verdict vocabulary change), and a migrated record that misstates
what the run said is worse than a missing one.

---

## Later steps this must not block

Out of scope now. Each is possible on this record without a schema change:

- **Re-run only what changed since a saved report.** Match a current citation to a stored row by `(claimText, url)`, as the request suggests, with `pageNum` to separate page cites of one book. Rows that match and whose `versions.prompt` equals the current one are carried over; the rest are checked. The anchor is deliberately *not* the key: it changes with ref names and reordering.
- **Resume an interrupted run.** Needs the same revision (restored mode's condition 3, on the rows that exist), `plan`, and the settings. It re-collects the citations, skips those with a row, re-fetches the sources of any open group, and appends rows to the same record. Source text is re-fetched, as decision 6 expects.
- **Re-check one row.** Has everything a check needs: `claimText`, `url`, `pageNum`, `citationText`, and `settings.provider`. Replaces the row by `rowId` and writes the record. A new `checkId` is logged, as for any check.

What would block them, and is avoided: storing the report as rendered HTML, or
as an append-only list without stable row ids.

---

## Code and testing

### Step 0: one report object

Today the run's state is about twenty fields (`reportResults`,
`reportGroupResults`, `reportRevisionId`, `reportProvider`, `reportSeverity`,
`reportKnowledge`, `reportLead`, `reportLeadOnly`, `reportUncited`,
`reportUncitedOnly`, `reportStopped`, `reportDurationMs`, `reportTokenUsage` …),
read directly by the renderer and the exports. They are gathered into one
`this.report`, shaped like the record above, with the live DOM nodes alongside
(`refElement` on rows, `block` on sentences) and stripped at serialization.
The exports and the render methods read `this.report` (or take a report as an
argument, for the exports). This is a refactor with no change in behaviour, and
lands first, with the existing report tests unchanged.

View-only state (`reportCardEls`, `reportDocOrder`, `severityInputs`,
`sourceCache`, `reportRunning`, `reportCancelled`) stays outside it; none of it
is saved.

### `core/saved-report.js` (pure; `node --test`)

| Export | Does |
| --- | --- |
| `SAVED_REPORT_SCHEMA_VERSION` | 1 |
| `serializeReport(report, { now })` | The record: strips DOM nodes, turns `refElement` into `ref` (given `{ anchor, href, section, sectionAnchor }` already read off the node by the caller), assigns `rowId`s, sets `bytes` |
| `reviveReport(record)` | The `this.report` shape with null DOM refs; normalizes `pending`/`running` phase states to `stopped` |
| `migrateSavedReport(record)` | `{ record }`, `{ discard: true }` or `{ newer: true }` |
| `deriveStatus(record, { runAlive, now })` | `interrupted` vs `running` |
| `selectForEviction(summaries, { now, limits, aliveRunIds })` | Which `runId`s to delete: revisions per article, count, age, size; never a live run or a newer schema |
| `reportsToReplace(summaries, finished)` | Same article and revision, finished earlier, not alive |
| `reportSummary(record)` | What the entry line shows: counts via `mergeReportUnits()`, status, time |

Tests: a round trip of every row type (solo, group with verdict, skipped group,
pending group, skipped row, error row, set-aside lead citation, severity,
knowledge, lead and uncited results) through serialize → JSON → revive gives the
same units from `mergeReportUnits()`; nothing in the record is a DOM node or a
function; no source text survives (a test feeds a report carrying `body` and
`opening` and asserts they're gone); migration of each version; retention edge
cases.

### `core/report-store.js` (IndexedDB adapter)

`openReportStore({ indexedDB })` returns `{ put, get, listForPage, listSummaries,
delete, clear, readMeta }`, or a no-op store whose every method resolves empty
when `indexedDB` is missing or opening fails. Every method catches and resolves;
none throws into the run. Indexes: `pageId`, `updatedAt`.

Tested against `fake-indexeddb` as a root `devDependency` (pure JS, MIT, used
only by tests; the userscript gets the browser's own). The alternative, a
hand-written fake of IDB requests and transactions, would be a second thing to
get right. Tests cover: the no-op store when `open()` throws (the private-window
case), a `put` that throws `QuotaExceededError`, the `clearedAt` check, and
`versionchange` closing the connection.

Both modules go into `scripts/sync-main.js`'s `CORE_ORDER`, after
`knowledge-check.js`, since `main.js` can't import. Both are additions to `core/`'s
published interface; nothing existing is renamed or changes shape, so the web
tool's `.d.ts` needs no edit until it uses them (it has no reason to: it has no
Verify All).

### In `main.js` (lifted into jsdom, as `tests/report_text.test.js` does)

- **Export parity:** build a live report in jsdom, generate both exports, serialize and revive it, generate again with `mw` stubs that name another title and a newer revision on screen; the outputs must be identical. This is the test for decision 4, and it fails if an export reads live state again.
- **No logging on restore:** `logVerification` stubbed to throw; open a saved report of every row type.
- **Snapshot links:** a snapshot row has *See it in revision* with `Special:PermanentLink/<rev>#<anchor>`, and no *Edit section*.
- **Restored vs snapshot:** a matching page gives restored; one changed claim at one anchor gives snapshot for the whole report.
- **Feedback:** the context carries the record's revision; a stored rating renders as given.
- **Storage failure:** with `indexedDB` undefined, Verify All runs and renders as now, and the entry line is absent.
- `tests/styles.test.js` and `tests/i18n.test.js` as below.

---

## UI text and styles

New strings, each through `this.t()` and into all five tables (fr, es, ru, he,
nl). Spanish uses bare infinitives for the action labels (*Abrir*, *Borrar los
informes guardados*) and impersonal `se` in prose; Hebrew uses verbal nouns for
labels (*פתיחה*, *מחיקת הדוחות השמורים*) and `יש ל…` / `אפשר ל…` in prose.

| String | Where |
| --- | --- |
| `Saved report · {time} · this revision` | Entry line |
| `Saved report · {time} · revision {rev}` | Entry line |
| `(the article has been edited since)` | Entry line |
| `{checked} citations checked, {flagged} flagged` (and the singular and the `{done} of {total}` forms) | Entry line |
| `Open` | Entry line, list |
| `Earlier reports ({count})` | Main view |
| `Interrupted` | Entry line |
| `In progress in another tab` | Entry line |
| `Interrupted after {done} of {total} citation` / `…citations` | Section status, exports |
| `Saved report of this revision ({time}).` | Banner |
| `Saved report of revision {rev} ({time}). The article has changed since: links open that revision, not the current page.` | Banner |
| `See it in revision {rev}` | Row details |
| `Saved {time}` | Footer |
| `Keep reports in this browser` | Setting |
| `Reports are kept in this browser only, for this wiki and this account, for up to 90 days. Turning this off deletes them.` | Setting note |
| `Clear saved reports ({count})` | Settings |
| `Delete every saved report on this wiki?` | Confirmation |
| `Saved reports deleted.` | Notice |
| `This report could not be saved in the browser.` | Notice |
| `A saved report from an older version of the tool could not be opened.` | Notice |
| `not checked (stopped)` | Already exists; reused for a pending group's head |

Times are formatted with `Intl.DateTimeFormat` in the UI language, not by hand.

**Styles.** The entry line and the banner are one new rule each in
`createStyles()`, on the report's scale: 13px for the line, 12px
`--sv-ink-4` for its second line and the banner, the accent for Open and the
revision link. No new colour, so no new token; an interrupted report uses no
colour of its own (its status is words). Nothing new scrolls on its own.
`tests/styles.test.js` covers it unchanged.

---

## Alternatives rejected (not covered above)

- **`localStorage`.** About 5 MB per origin, shared with every user script and gadget on the wiki, synchronous, and strings only. A large report could take a large part of it and break someone else's script. Decided before this doc; noted for completeness.
- **Keeping the source text so a saved report can be re-verified offline.** Decision 6. A re-check fetches the source again anyway, and the source may have changed, which a re-check should see.
- **Storing the rendered HTML of the report.** Fastest to restore, but it can't be exported (decision 4), migrated, or re-checked, and it would freeze the old UI's markup and styles into the store.
- **Extending the leave-page prompt to finished reports.** Decision 5.
