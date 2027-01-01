# CLAUDE.md

Last verified: 2026-05-06

## Project Overview

Wikipedia citation verification user script. An AI-powered sidebar tool that lets Wikipedia editors verify whether citations actually support the claims they're attached to. Users click citation numbers, the tool fetches source content via a CORS proxy, sends claim+source to an LLM, and displays a verdict (Supported / Partially Supported / Not Supported / Source Unavailable).

**Repository:** `alex-o-748/citation-checker-script`

## Project Structure

```
main.js                          # Main Wikipedia user script (~2,700 lines, single class)
package.json                     # Top-level deps + `npm test` / `npm run build` scripts
core/                            # Shared logic, imported by benchmark/, cli/, service/, the web UI, and main.js (via sync)
  claim.js, feedback.js, parsing.js, prompts.js, providers.js, quote.js, urls.js, worker.js
  models.js                      # Provider/model registry — the one place a model id is named
  release.js                     # SCRIPT_VERSION and the record of named versions (see "Versions" below)
  pipeline.js                    # verifyCitation(): fetch -> prompt -> model -> parse -> quote, in one call
  lead.js, lead-check.js         # The lead check: lead sentences and body, and every lead sentence against the body (see "The lead check" below)
  saved-reports.js, report-store.js  # Saved Verify All reports: the record, retention, and the IndexedDB adapter (see "Saved reports" below)
cli/verify.js                    # Node CLI front-end (verify a single citation from the command line)
bin/ccs                          # Executable shim for the CLI
scripts/sync-main.js             # Inlines core/ modules into main.js for the userscript build
tests/                           # `node --test` suite (run via `npm test`)
benchmark/
  package.json                   # Benchmark-only deps
  extract_dataset.js             # Extract claim/source pairs from Wikipedia
  run_benchmark.js               # Run LLM verification on dataset (parallelized; see Benchmark Suite)
  analyze_results.js             # Calculate metrics and confusion matrices
  generate_comparison.js         # Generate comparison CSV
  compare_results.js             # Pure-ESM comparison engine for two results.json runs (control vs treatment)
  render_compare.js              # JSON / Markdown / self-contained HTML renderers for ComparisonResult
  wice.js                        # Pure WiCE -> dataset-row transform (external benchmark; see below)
  convert_wice.js                # Fetch + convert WiCE into dataset_wice.json (gitignored, regenerate with npm run wice:convert)
  dataset.json                   # Current dataset (263 entries: v1: 76 + v2: 34 + v3: 79 + v4: 74; counts drift as rows are added)
  dataset_v1.json                # Frozen v1 snapshot for reproducing original analysis
  dataset_v3.json                # Frozen v3 snapshot (post strict-rubric audit, 2026-04-30)
  results.json                   # Raw benchmark results
  results_v1.json                # Frozen v1 results snapshot
  results_v3.json                # Frozen v3 results snapshot
  analysis.json                  # Calculated metrics
  analysis_v1.json               # Frozen v1 analysis snapshot
  analysis_v3.json               # Frozen v3 analysis snapshot
Benchmarking_data_Citations.csv  # Source ground truth data (Dataset version + WMF override columns)
service/                         # Toolforge batch pipeline: select -> extract -> fetch -> verify -> store (see Batch Pipeline below)
feedback-loop/                   # Editor feedback -> confirmed field-set rows + a daily log monitor (see Feedback loop below)
fact-hunt/                       # Standalone app for non-editors: spot where an article disagrees with its source, then fix it or tag the source (its README; docs/design-plans/2026-11-23-fact-hunt-app.md)
.github/workflows/               # Scheduled jobs: talk-page scraper, edit-log sweep, feedback triage + monitor (not test/build CI)
docs/                            # Reference docs + design plans (see docs/README.md)
```

## Architecture

- **Single class pattern:** `WikipediaSourceVerifier` in an IIFE wraps all functionality
- **No build system:** Pure ES6+ JavaScript loaded directly as a Wikipedia user script
- **Event-driven:** DOM event listeners and OOUI button callbacks
- **Provider abstraction:** Multiple AI providers (Claude, Gemini, OpenAI, PublicAI/Qwen/OLMo/Apertus) with unified interface
- **CORS proxy:** Source content fetched via `publicai-proxy.alaexis.workers.dev`
- **State:** Class instance variables; user preferences in `localStorage`

## Code Conventions

- `'use strict'` mode
- Class-based OOP with camelCase methods/properties
- Async/await for all API calls and async operations
- CSS-in-JS via `createStyles()` method (no external stylesheets)
- OOUI (OOjs UI) for buttons and dialogs, lazy-loaded via MediaWiki
- Error handling with try-catch; rate limiting with exponential backoff for 429s
- Inline comments for non-obvious logic

## Key Methods in main.js

| Method | Purpose |
|--------|---------|
| `constructor()` | Initialize providers, state, UI |
| `createUI()` / `createStyles()` | Build sidebar HTML and CSS |
| `createOOUIButtons()` | Provider selector, verify/report buttons |
| `attachReferenceClickHandlers()` | Handle citation [N] clicks |
| `extractClaimText()` | Extract claim text between adjacent citations |
| `fetchSourceContent()` | Fetch source via CORS proxy |
| `ensurePdfJs()` / `extractPdfText()` / `handlePdfFileSelected()` | PDF upload for offline sources: lazily load PDF.js (pinned UMD build from cdnjs), pull the text layer, and feed it into the manual-source-text pipeline (empty text ⇒ "looks scanned, paste instead") |
| `generateSystemPrompt()` / `generateUserPrompt()` | Build LLM prompts |
| `buildQuoteView()` / `quoteHtml()` | Verify the model's `source_quote` against the source text and render it as an evidence block (see "Source quotes" below) |
| `verifyClaim()` | Single citation verification flow |
| `callProviderAPI()` / `callProviderAPIGroup()` | Route to provider-specific API (single source / collective multi-source) |
| `verifyAllCitations()` | Batch verify all article citations |
| `verifyGroupCollective()` | Collective verdict for an adjacent-citation group (combines the group's sources into one LLM call; see `docs/design-plans/2026-06-23-collective-group-verification.md`) |
| `getReportUnits()` | Merge per-source results + collective group verdicts into one entry per claim (drives summary pills + exports) |
| `generateWikitextReport()` | Generate wiki markup for failed citations |
| `buildQuoteView()` / `quoteHtml()` | Verify the model's `source_quote` against the source text and render it as an evidence block (see "Source quotes" below) |
| `logVerification()` | Mint a `check_id`, log the verdict + claim + rationale + source quote to the worker, return the id |
| `buildFeedbackControls()` | Yes/No/Comment row under a result; ratings go to Neon, comments to the talk page (see `docs/worker-logging-reference.md`) |
| `assessSeverity()` / `showSingleSeverity()` / `rankReportBySeverity()` | Opt-in severity pass (`core/severity.js`'s `runSeverityPass()`) for a flagged verdict: in the single-check view, and as a second phase of Verify All (see "Severity ranking" below) |
| `applyReportSort()` / `renderReportSeverity()` | Report order: article order, or "Most serious first" by `compareSeverity()` on a severity-ranked report. Moves whole cards and group blocks; never hides one |
| `articleLead()` / `runReportLeadCheck()` / `renderReportLead()` | The lead check (`core/lead-check.js`): the last phase of Verify All; the report's lead section (see "The lead check" below) |
| `findingHtml()` / `toggleFinding()` / `handleFindingClick()` | The one row every report finding uses (citations, groups and their sources, lead sentences): head line, claim and comment clamped while closed, everything else in details opened on demand (see "The report view" below) |
| `renderReportBar()` / `updateReportProgress()` / `renderReportSummary()` | The report's bar (status and Stop while a run is going; Back and Copy report after), and the citations section's status, distribution bar, filter chips and sort order |
| `articleUncited()` / `runReportUncitedCheck()` / `renderReportUncited()` | The uncited-text check (`core/uncited-check.js`), opt-in: a phase of Verify All after the lead's, on its own model (`uncitedProvider()`); the report's "Uncited text" section, the lead's shape with `findingHtml()` rows (see "Uncited text is checked" below) |
| `getCountedReportUnits()` | `getReportUnits()` minus set-aside lead citations: what the summary, the severity ranking and the exports count |
| `beginSavedReport()` / `scheduleReportSave()` / `finishSavedReport()` / `renderSavedReports()` | Saved reports: Verify All's two exported texts kept in IndexedDB as the run goes, listed under "Previous reports" in the main view with the report bar's own Copy report menu (see "Saved reports" below) |
| `runReportKnowledgeCheck()` / `renderReportKnowledge()` | The knowledge check (`core/knowledge-check.js`), opt-in: a phase of Verify All after the uncited check; a doubted citation gets a quiet "?" and sorts first within its severity tier (see "The knowledge check" below) |

## Benchmark Suite

```bash
cd benchmark
npm install

# Available npm scripts:
npm run extract               # Extract dataset from Wikipedia (all rows)
npm run extract:dry           # Dry-run extraction
npm run extract:v1            # Extract only original v1 rows (reproducing baseline)
npm run extract:v3            # Extract only v3 (WMF) rows
npm run benchmark             # Run benchmarks on all providers (all rows)
npm run benchmark:publicai    # Run specific provider
npm run benchmark:v1          # Run benchmark on v1 entries only
npm run benchmark:v3          # Run benchmark on v3 entries only
npm run analyze               # Analyze results
npm run analyze:v1            # Analyze results filtered to v1 entries
npm run analyze:v1-snapshot   # Re-derive analysis from frozen v1 snapshots
npm run analyze:v3            # Analyze results filtered to v3 entries
npm run analyze:v3-snapshot   # Re-derive analysis from frozen v3 snapshots
npm run analyze:full-sources       # Score only rows whose source was stored whole
npm run analyze:truncated-sources  # Score only rows whose source hit a fetch cap
npm run report                # Generate markdown report
npm run compare               # Compare two results.json runs (delegates to `ccs compare`; see docs/comparing-benchmark-runs.md)
npm run roc                   # ROC curve + AUC per provider, all scoreable rows (see docs/roc-curves.md)
npm run roc:strict            # Same, over the strict set — rows whose source was stored whole

# WiCE — external benchmark (see docs/wice-benchmark.md)
npm run wice:convert          # Fetch + convert WiCE dev+test -> dataset_wice.json
npm run wice:benchmark        # Run providers against dataset_wice.json
npm run wice:analyze          # Metrics for the WiCE run
npm run wice:analyze:unanimous  # Score only rows whose label isn't a projection artifact

# Lead check — lead sentences labeled against their article body (see "The lead check")
npm run lead:extract -- --titles-file <path> --wiki enwiki  # -> dataset_lead.json (keeps existing labels)
npm run lead:benchmark -- --providers=hf-gpt-oss-20b         # -> results_lead.json
npm run lead:analyze                                         # Score labeled sentences
```

`run_benchmark.js` and `analyze_results.js` both take `--dataset` / `--results` (and the analyzer `--analysis`), which is what lets an alternate corpus run without touching `dataset.json` / `results.json`.

### WiCE (external benchmark)

`benchmark/dataset_wice.json` is [WiCE](https://github.com/ryokamoi/wice) (Kamoi et al., EMNLP 2023) converted to our row schema — 707 human-labeled Wikipedia claim/source pairs nobody on this project selected or annotated. It is deliberately a **separate file**, never merged into `dataset.json`: merging would disturb the frozen v1/v3 snapshots, and WiCE's label mix is unrepresentative by design, so pooling would silently change what headline accuracy means.

It is **gitignored and regenerated** (`npm run wice:convert`), not committed — 7 MB, and deterministically rebuildable byte-for-byte, with a sha256 in its metadata to prove it. `dataset.json` is committed for the opposite reason: live Wikipedia and live source fetches make it unreproducible.

**Read `docs/wice-benchmark.md` before quoting a WiCE number.** The one thing to know going in: WiCE's annotators labeled *subclaims*, and claim-level labels are projected from them (all-supported → supported, all-not-supported → not-supported, anything mixed → partially-supported). That rule is not our rubric, and it is why ~57% of rows are `Partially supported`. The converter therefore records `wice_label_projection` per row — `unanimous` (subclaims agreed; the label means what ours means) or `mixed` (the label is an artifact of the rule) — and `analyze_results.js --projection unanimous|mixed` scores either subset. A verifier that does well on `unanimous` and badly on `mixed` is likely applying our rubric correctly and being marked wrong by WiCE's projection.

WiCE also has no `Source unavailable` rows and ships frozen 2023 Common Crawl evidence rather than live URLs, so a WiCE run exercises the prompt and model but **not** the CORS-proxy fetch path.

### Truncated and excluded benchmark rows (read before quoting a headline accuracy)

Two dataset fields decide which rows a run is scored on. Both exist because a
row can be *unlabelable* without being *wrong* — see
`docs/benchmark-ground-truth-audit-2026-09-06.md`.

- **`source_truncated`** — the stored `source_text` stops at a fetch cap (the
  proxy's, which was 12,000 chars when the current dataset was extracted, or
  50,000 from the direct-fetch fallback) rather than at the end of the document.
  48 of 189 rows. The label was made by a human reading the
  whole page, so a wrong verdict on such a row may be the tool failing to see the
  evidence rather than the model misjudging it: truncated rows score **46.6%**
  against **60.9%** for whole ones, and falsely report a citation as failing on
  **18.4%** of calls. `extract_dataset.js` records this at fetch time via
  `proxyContentTruncated()`, which calls `core/worker.js`'s
  `isContentTruncated()` — the same rule the userscript and batch pipeline apply.
- **`excluded_reason`** — the stored source is not the cited source at all (dead
  fetch, bot wall, an archive banner with no article behind it). 11 rows. Set from
  the `Exclude reason` column in `Benchmarking_data_Citations.csv`.

`analyze_results.js` drops excluded rows by default (`--include-excluded` keeps
them, and the count is always printed) and takes
`--truncation all|full|truncated`, which filters like `--version` and
`--projection` do. An unfiltered run prints the pooled split.

**These rows are flagged, not deleted, and that is deliberate on two counts.**
The userscript hit the same 12,000-char cap at the time, so truncated rows reproduce a real
production failure — deleting them would raise the headline ~4 points while the
tool got no better, and would remove the only evidence the failure exists. And
excluding by deleting CSV lines would shift every `row_<csv_line>` id after the
deletion, which is the misalignment described under "Benchmark row_id fragility"
below; a test pins each id to its CSV line so a future deletion fails loudly.

The filter **refuses** to run against a dataset carrying no `source_truncated`
anywhere (the frozen v1/v3 snapshots) rather than reading absent as `false`,
which would report every row as whole and be confidently wrong.

### What counts as a truncated source (read before touching `isContentTruncated`)

`core/worker.js`'s `isContentTruncated()` is the one rule, shared by the
userscript, the batch pipeline and `extract_dataset.js`: **the fetcher's own
`truncated` flag decides whenever the response carries one**, and only a
flagless response is judged by length — landing exactly on the Cloudflare
Worker's `.substring(0, 100000)` cap (`WORKER_CONTENT_CAP`).

It used to be `truncated === true || length >= 12000`. The 12,000 was the
Worker's old cap. Once that rose to 100,000, and tf-source-fetcher started
returning whole pages, the rule marked long-but-whole sources as truncated (35
of 143 Worker fetches of the benchmark sources on 2026-10-02). That matters
beyond the label: the batch pipeline discounts severity and drops some
findings on a truncated source. tf-source-fetcher always sends the flag, and it
is the only signal for a page it clamped *before* extraction, which can come
back well under any length threshold.

If the Worker's cap changes again, change `WORKER_CONTENT_CAP`.

### Undecodable sources are a failed fetch, never content (read before touching `encodingDamage`)

Until 2026-11-05 both fetchers decoded every page as UTF-8, so a Windows-1251 /
KOI8-R page — older Russian sites, and Wayback snapshots of them, whose raw
`id_` endpoint carries no charset header — reached the model as a wall of
U+FFFD with a 200 and "content retrieved". The model then sometimes said
SOURCE UNAVAILABLE and sometimes reported a passage that is in the source
verbatim as "not mentioned" (ru:Еврейские беженцы [62], reported by an editor).

- **The fix is in the fetchers**: `src/charset.js` in `alex-o-748/public-ai-proxy`
  and in `alex-o-748/tf-source-fetcher` (same rule in both: BOM > header >
  `<meta>` > valid-UTF-8 > a Windows-1251/KOI8-R/Windows-1252 guess).
- **`core/worker.js` is the backstop.** `encodingDamage()` flags text that is
  mostly U+FFFD (or UTF-8-read-as-Latin-1 mojibake), and `fetchViaProxy()`
  returns it as `{ content: null, error: UNDECODABLE_SOURCE_ERROR }`. It is not
  retried (same bytes, same result), but `fetchSourceContent()`'s archive → live
  and live → Wayback fallbacks run, and with nothing readable the check ends as
  SOURCE UNAVAILABLE. `classifyFetchError()` buckets it as `undecodable`.
- `service/run-encoding-audit.js` re-fetches every source URL in a findings CSV
  and counts what still comes back garbled — run it over a regenerated batch.

### The positive class is the failing citation (read before quoting a TPR/FPR)

**Positive = ground truth is anything but `Supported`** — `Partially supported`,
`Not supported`, or `Source unavailable`. That is the case requiring treatment:
the citation an editor has to act on. Everything that scores detection in this
repo uses that direction.

| | Means | Better |
|---|---|---|
| **TPR** | of citations that genuinely fail, the share the tool flags | higher |
| **FPR** | of citations that are genuinely fine, the share the tool flags anyway | lower |

So **FPR here is the same quantity the rest of the repo already calls a false
positive** — the tool crying wolf on a good citation. It matches the "falsely
report that a citation fails" measure in
`docs/benchmark-ground-truth-audit-2026-09-06.md` and the "False Positives
(overcautious)" counts in `docs/llm-benchmarking-overview.md`.

This is written down in four places (here, `benchmark/roc.js`'s header,
`docs/roc-curves.md`, and the `positive_class` field of every `roc*.json`)
because it has twice been read the other way round — treating `Supported` as
positive, which silently inverts every published TPR and FPR. `tests/roc.test.js`
opens with four tests that fail loudly if the class is flipped back.

Note AUC is invariant to the choice: flipping both the class and the score
direction leaves the ranking statistic identical. Only the axes and the
operating point change, and those are the parts people interpret. Operating
points under the old framing are exact complements — subtract from 1 and swap
TPR/FPR.

### One provider table, one verification sequence (`core/models.js`, `core/pipeline.js`)

Two things used to be re-stated by every front end, and drifted:

- **Which model each provider calls.** `main.js`'s `this.providers` literal and `cli/verify.js`'s `PROVIDER_MODELS` each held a copy, and the standalone web tool (`alex-o-748/citation-checker`) held a third that had gone stale — pinned to `gemini-1.5-flash` and to `claude-sonnet-4-5-20250514`, a model id that does not exist. `core/models.js` is now the only place a model id is written down. `main.js` does `this.providers = PROVIDERS`, `cli/verify.js` calls `modelFor(provider)`, and the web tool imports the table directly.
- **The five steps of a check** — fetch the source, build the prompts, call the model, parse the verdict, verify the quote. `core/pipeline.js`'s `verifyCitation()` is that sequence. `cli/verify.js` is now argv parsing, exit codes and stdout around one call to it; the web tool is React around the same call. It never throws for an expected failure — a dead source, a 429, unreadable model output all come back as `{ ok: false, stage }` (`VERIFY_STAGES`), because each front end maps those onto a different surface (exit codes, a toast).

`pipeline.js` is deliberately **not** in `scripts/sync-main.js`'s `CORE_ORDER`. `main.js`'s flow is interleaved with sidebar state — cancellation ids, the per-source cache, the manual-paste override, group verification — and does not collapse into a single call yet. It still shares the parts below the pipeline (`prompts.js`, `providers.js`, `parsing.js`, `quote.js`), so there is no second prompt or second parser, only a second sequencer.

### The model is told what the source is (read before touching `generateUserPrompt`)

Since `PROMPT_VERSION` v3 (2026-11-15), the user prompt can carry three lines between the claim and the source text. These are the footnote as the article shows it (`Citation (as given in the article): …`), the cited URL, and today's date. Without them, a claim "named market leader in the Handelszeitung" failed on handelszeitung.ch, and an article's own "on Thursday" could not be resolved (`docs/design-plans/2026-11-08-fixable-causes-of-disputed-verdicts.md` §1).

- **Where it comes from.** `core/urls.js`'s `extractReferenceText()` reads it, and `collectCitations()` carries it as `referenceText`. Chrome is removed by element where it has one (backlinks, CSS, COinS, `.reference-accessdate`, `.Abrufdatum`). English and Russian archive phrases are removed by pattern. sfn short cites get their full citation, and sub-references get their main reference.
- **What it is evidence for.** The system prompt allows it to show who published the source, who wrote it and when. It is not evidence for anything else in the claim, and the source's own text wins if the two disagree. Don't let a citation line support the claim's substance: an editor's footnote can carry a `|quote=`, and the prompt rule is the only thing keeping the model off it.
- **Every argument is optional.** A caller passing none gets the old two-part prompt byte for byte, so existing `core/` consumers keep working. Every front end in this repo now passes them. The benchmark reads `citation_text` from `dataset.json` (`benchmark/add_citation_text.js` backfills it), and `BENCHMARK_TODAY` pins the date for a replay.
- **Measured** (`docs/citation-details-benchmark-2026-11-15.md`; the 2026-11-17 re-run on 263 rows supersedes the first reading): on Supported vs everything else, v3 is within a point of the old prompt on GPT-OSS-20b and Qwen3.8. Removing "and for nothing else in the claim" costs GPT-OSS about 2 points in all four of its runs, so keep the clause. Few benchmark rows test the target case, so the field replay of rated date rows is still the deciding check.
- **Published interface.** `generateUserPrompt`'s third argument, `generateGroupUserPrompt`'s `{ today }`, the `citation` on `assembleGroupSources()`/`groupSourceEntries()` entries, `verifyCitation({ citationText, today })` and `extractReferenceText`/`todayIsoDate` are additions. The web tool's hand-written `.d.ts` needs them before it can use them.

### Downstream consumer: the standalone web tool

`alex-o-748/citation-checker` is a React/Vite single-page app that verifies a citation from a Wikipedia URL, outside the userscript. It is a **UI shell only**: it depends on this repo as an npm package (`github:alex-o-748/citation-checker-script`) and holds no prompt, no provider call, no parser, no model id of its own. Everything it does runs in the browser through `core/` — the same path `main.js` takes, so the web tool cannot drift from the userscript's verdicts.

Practical consequence for changes here: `core/` is now a **published interface**, not just an internal one. Renaming an export or changing a return shape in `models.js`, `pipeline.js`, `citations.js`, `claim.js`, `urls.js`, `quote.js`, `verdicts.js`, `worker.js` or `feedback.js` breaks that app's build. Its `client/src/types/citation-checker-script.d.ts` mirrors those signatures by hand, so a signature change needs a matching edit there.

### Module system and shared logic

`benchmark/` is ESM (`"type": "module"` in `benchmark/package.json`) and imports `extractClaimText` from `../core/claim.js`. Editing claim-extraction logic in `core/` automatically affects both the userscript (`main.js`, via the sync script) and the benchmark — no second copy to keep in sync.

`benchmark/compare_results.js` and `benchmark/render_compare.js` are self-contained — they take already-loaded `results.json` / `dataset.json` shapes and don't import from `core/`. The `ccs compare` CLI in `cli/compare.js` is the file-IO layer that wires them up.

**Required environment variables:**
- `ANTHROPIC_API_KEY` - Claude
- `OPENAI_API_KEY` - OpenAI
- `GEMINI_API_KEY` - Gemini
- `PUBLICAI_API_KEY` - PublicAI models

## Batch Pipeline (`service/`)

A separate, Toolforge-hosted pipeline that runs citation verification unattended, at scale, over a queue of articles rather than one citation a user clicked — the WMF "Edit Suggestions" integration described in `docs/design-plans/2026-08-07-batch-source-checks-for-edit-suggestions.md`. It imports `core/` directly (like `benchmark/` and `cli/` do) and shares no code with `main.js` beyond that.

**Now a single runnable pipeline** (`service/run-sweep.js`, landed 2026-08-24): select → extract → fetch → verify → assemble → CSV, in one command. Every stage is built; source fetching (stage 3) is still stubbed by default, so a default run's findings are all `SOURCE UNAVAILABLE` until `--live-source-fetch` is passed. That flag needs no permission: WMCS cleared unattended fetching of third-party publisher URLs from Toolforge on 2026-09-13, closing the last open part of `docs/design-plans/2026-08-24-csv-deliverable-and-component-names.md`'s G3 (that doc is a dated design record and still describes the gate as open — this line is the current status). It stays opt-in so a default run costs nobody else's bandwidth. See that doc for what else is still open (the publication filter; the read API stage 6 was originally specified as).

One noun per component; anything runnable is prefixed `run-`:

| Stage | Component | File | Does |
|---|---|---|---|
| 1 Select | **Article Picker** | `service/article-picker.js` + `service/replicas.js` | Builds and runs the Wiki Replicas query that picks candidate articles (e.g. pages carrying `{{Failed verification}}`) |
| 2 Extract | **Claim Extractor** | `service/claim-extractor.js` | Fetches an article's rendered HTML at a pinned revision and pulls out each citation's claim text, `<ref name="...">` when present, and adjacent-citation group metadata (`core/citations.js`) |
| 3 Fetch | **Source Fetcher** | `tf-source-fetcher` (separate Toolforge tool), reached via `core/worker.js`; scheduled by `service/host-pool.js` | Retrieves the cited source's content. **Stubbed by default** — opt in per-run with `--live-source-fetch`. No longer gated: WMCS cleared unattended Toolforge fetching on 2026-09-13. Fetches `--fetch-concurrency` sources at once (default 4) but **never two requests to one host at a time** — the Wayback fallback's archive.org hops included — so a publisher sees no more than a serial fetch gave it. A publisher the fetcher reports unreachable with a reproducible `errorCode` (`ENOTFOUND`, connect timeout, certificate; a refused connection is still retried) skips retry and goes straight to Wayback. A host that refuses 5 connections (or answers 429) in a row gets nothing for 5 minutes, and its requests are answered at once without retry (`createHostGate()`'s refusal breaker): web.archive.org refused every request from the fetcher on 2026-12-12, and each archived citation used to spend ~10s in retries in that one host's queue. web.archive.org has its own rules (`HOST_POLICIES` in `service/host-pool.js`), from the limit archive.org described: an address opening ~20 connections in ~40s is refused for ~1 minute, and all of Toolforge shares one address. So its requests start at least 3s apart, and the first refusal or 429 pauses it for 70s. tf-source-fetcher keeps one connection to it open (keep-alive), so paced requests don't count as new connections. The next article is fetched while the current one is checked (`generateTasks()` in `run-sweep.js`), one article ahead |
| 4 Verify | **Verifier** | `service/verifier.js` | One model call per claim → verdict (`verifyCitation`), plus one collective call per adjacent-citation group (`verifyGroup`, using `core/groups.js`'s dedup/skip rules — shared with the userscript's own group verification) — via `core/prompts.js` / `core/providers.js` / `core/parsing.js`. Calls the **LLM Router** (`tf-llm-router`, a separate Toolforge tool) for the model call itself. Halts the whole run (doesn't just log) on a 401/402/403 from the model, so a spent API budget can't silently turn into a queue of wrong "source unavailable" rows |
| 5 Store | **Finding Builder** + **Findings Store** | `service/finding-builder.js` + `service/findings-store.js` + `service/toolsdb.js` | Turns a verdict (solo or collective — `assembleFinding` / `assembleGroupFinding`) into a row (claim hash, TTL, `published:false` pending a precision threshold — see the design doc) and upserts it into ToolsDB's `citation_findings` table |
| 6 Report | **Findings Report** | `service/csv-report.js` | Turns computed findings into a shareable CSV — the default sink for `service/run-sweep.js`. A read API (the parent design's original stage 6 spec) is still gated on the Suggestions team answering how claim text maps to a wikitext location |

Runnable entry points, each a thin wiring layer over the components above:

| Runner | Does | Outbound network |
|---|---|---|
| `service/run-pick.js` | Stage 1 only, prints selected articles as JSON | Wiki Replicas |
| `service/run-pick-pilot.js` | Stage 1 + a citation-extraction pass, writing a `--titles-file` for `run-sweep.js` — the batch mix (see **Article selection** below) | Wiki Replicas, Wikipedia REST |
| `service/run-extract.js` | Stages 1-3, prints a citations/URLs/fetched/failed funnel | Wiki Replicas, Wikipedia REST, source fetcher (opt-in) |
| `service/run-replay.js` | Stages 4-5 over `benchmark/dataset.json`'s stored claim/source pairs instead of live fetching — the integration test for verify+store with zero third-party requests | Model API only (+ Wikipedia REST to resolve page IDs) |
| `service/run-sweep.js` | **All six stages**, writing a CSV and upserting every finding into ToolsDB (`--no-store` for CSV only) | Wiki Replicas, Wikipedia REST, model API, ToolsDB, source fetcher (opt-in) |
| `service/run-checks.js` | Post-run checks over a findings CSV (`run-sweep.js` also runs them at the end of every sweep; see below) | None |
| `service/run-import-findings.js` | Upserts findings CSVs into ToolsDB: backfills batches run before storing was the default, or after failed writes. Idempotent | ToolsDB |
| `service/run-edit-followup.js` | Not a pipeline stage: reads a Neon `verification_logs` export and the article histories after each check, and reports how often flagged citations were changed by a human edit against Supported ones from the same runs. See `docs/edits-after-checks.md` before quoting it | Wikipedia Action API |
| `service/run-build-cards.js` | Turns stored findings (ToolsDB or batch CSVs) into the Fact Hunt app's cards: the "could both be true?" model call, then protection and freshness checks against each article's current revision (biographies of living people are dealt since 2026-11-28). Daily, cached. The live app's build passes `--confirmed service/cards/confirmed-enwiki.json`: only cards a second model confirmed as contradictions are dealt. `--confirmed-added` is the second list, which the daily enwiki sweep grows (`fact-hunt/README.md`) | Wikipedia API, Lift Wing, Pageviews, model API, ToolsDB (opt-in) |
| `service/run-periodic.js` | One unattended run, for a scheduled job (`service/jobs.yaml`): pick → sweep → delivery file → second-model rechecks → review, each a child process, into `~/sweeps/<wiki>/<UTC time>/` | Everything the steps use |

### Scheduled runs (`service/run-periodic.js`, `service/jobs.yaml`; read before adding a step)

The wrapper holds no verification logic: only the step order, the file each step hands the next, and what each exit code means. Rules to keep:

- **The jobs pass `--concurrency=16 --delay-ms=0` to the sweep** (`jobs.yaml`). Measured 2026-12-23, after Wikimedia sped up Lift Wing's Qwen3.8 (via tf-llm-router): 2.2 calls/s at 16 in flight (median 5.6s), 3.0 at 32 (8.8s), 3.3 at 64 (14.0s); on 2026-12-12 it topped out at about 1.1 calls/s and the jobs ran at 4. More in flight makes every caller wait longer, the userscript's included. `run-sweep.js`'s own defaults (1, and a 1s pause) are unchanged.
- **Each step is a child process**, not an imported `main()`, so a step's memory is returned before the next starts (the sweep and the import were each OOM-killed once on the November 2026 ruwiki rerun).
- **A sweep exiting 5 doesn't stop the run.** The CSV is complete; the later steps run and the run exits 5 at the end, so `emails: onfailure` reports it. Any other failure of a non-review step stops the run with that step's own code (3 auth/billing, 4 model service down).
- **A recheck pass that mostly errored fails the run** (exit 7, more than `--max-recheck-error-share`, default half, of its rows). `run-recheck.js` records a model call that kept failing as an ERROR row, leaves it out of the kept file and still exits 0, so a Hugging Face outage would otherwise look like a week with nothing to deliver. Resuming redoes that pass from scratch, since `--resume` would skip its ERROR rows as done.
- **Runs never overlap**: `~/sweeps/<wiki>/.lock`, exit 6. A lock older than `--stale-lock-hours` (72) is taken over, since an OOM-killed job runs no cleanup.
- **The recheck passes are chained**, each reading the previous pass's `-kept.csv`. The defaults (Qwen3-32B, then GLM-5.2, via tf-llm-router `/hf`) are the two-model agreement measured on the 50 labelled ruwiki contradictions (83% precision). GLM-5.2 has to be on the router's allowlist.
- **The daily enwiki job feeds Fact Hunt** (`--confirm-cards`, `service/run-confirm-cards.js`): 5 articles a day that anyone can edit (`--pick-arg=--skip-protected`; the app never deals a protected article's card) and that have at most 500 citations (`--max-citations`, so one huge list can't become most of the run), one GLM-5.3 recheck pass, and only NOT SUPPORTED / `contradiction` from that pass goes on the list. The kept file alone isn't enough, since it includes omissions. An id deleted from the list by hand is never added back.
- **`--resume <run id>`** skips finished steps and passes `--resume` to the sweep and rechecks.
- **Each run can email its summary** through Toolforge's mail relay (`service/mail.js`, no dependency, `mail.tools.wmcloud.org:25`, no login from a job), to `SWEEP_EMAIL_TO` (a `toolforge envvars` value, so the address is in no repo file and never in `run.json`). It sends after every run unless `--email-on problems` is passed. The jobs framework's `emails: onfailure` reaches only the tool's maintainers and sent nothing for the first scheduled run's exit 5. A failed send is logged and never changes the exit code.
- **It changes no selection policy.** The pick still leaves out every article with a stored finding, so each run checks only new articles; nothing re-checks expired or edited ones. Nothing is published on the wiki, and old run directories are never deleted.

### The router key (`LLM_ROUTER_KEY`; read before adding a caller of tf-llm-router)

tf-llm-router spends the tool's own HF credits and Lift Wing quota, so it limits keyless callers to one shared budget (`RATE_LIMIT_GLOBAL_PER_MIN`, 60/min), which every userscript user draws on. Server-side callers hold one of its `ROUTER_API_KEYS` as `LLM_ROUTER_KEY` and skip that limit: the sweep, rechecks and replay (`makeModelCaller()`'s default), `run-build-cards.js`, the public API (`api/verify.js`), `ccs verify` and `run_benchmark.js`. Set it with `toolforge envvars create LLM_ROUTER_KEY` in each tool that runs them. Rules to keep:

- **Only `core/providers.js`'s `routerAuthHeaders()` attaches it**, and only to `LLM_ROUTER_BASE`'s exact origin, so a `workerBase` aimed at the Cloudflare worker or a fixture never receives it. The router ignores the header until it has keys, so it can be sent before the router is deployed with them.
- **Never in the userscript.** `core/` reads no environment; Node entry points read `process.env` and pass `routerKey` down.
- **Never to code nobody reviewed.** In `feedback-fix-proposer.yml` only the benchmark *before* the agent gets the secret; the one after runs the agent's edits to `core/`, so it runs keyless at 2 in flight. `tests/workflow-guard.test.js` pins it.

### ToolsDB is the record of what has been checked (read before adding a per-batch exclude list)

Since 2026-10 `run-sweep.js` stores every finding in ToolsDB by default, and `run-pick-pilot.js` leaves out every article that already has a stored finding for its `--wiki` (by page id, `selectCheckedPageIds()` in `service/findings-store.js`). That replaces passing one `--exclude-titles-file` per earlier batch, which had grown to five flags by the fifth ruwiki batch. Escape hatches: `--no-store` on the sweep (off Toolforge), `--no-exclude-checked` on the pick.

- **The CSV is still the record; the store follows it.** A failed ToolsDB write is counted and reported, never fatal to the sweep, and the summary prints the `run-import-findings.js` command that backfills it. Halting a day-long batch over a database hiccup costs more than the row.
- **The pick fails if it can't read ToolsDB**, rather than continuing without the filter: silently re-picking checked articles is the failure the filter exists to prevent.
- **Every earlier batch is in ToolsDB since 2026-12-05**, enwiki and ruwiki alike. Before that the filter missed about 1,100 checked ruwiki articles (only 23 were stored) and 203 enwiki ones. For each article, the import took the rows of the newest CSV that checked it. The oldest enwiki CSVs (September 2026) have empty `page_id` and `revision_id` columns. `run-import-findings.js` skips a row with no page id, and ToolsDB refuses one with no revision. So page ids were looked up by title, and revisions were taken as the one live when the CSV was written. Four titles no longer exist and were left out. The files and scripts are in the tool's `~/backfill-*-2026-12-04/`.
- **Apply migrations 003, 004 and 005 (`service/migrations/`) before the first store**, and 006 before the first store or import of any kind once the lead check is deployed, not only a `--lead-check` sweep: it adds `check_kind` and `lead_demoted`, and `buildUpsertQuery()` names both on every row, so without it every write fails with an unknown column (the sweep still finishes and writes its CSV; backfill with `run-import-findings.js` after migrating). 003 (citation_number INT → text) had never been applied to the live table when storing became the default; the first backfill lost ~10% of rows to `Incorrect integer value: 'a'` / `'2, 3'` until it was. 005 makes it TEXT, since a collective row joins every member's number and overflowed 64 characters. 004 widens `reason_type` (the pipeline writes 23-byte reasons into a 16-byte column) and `group_id` (Cyrillic ref names), and makes `provider` `NOT NULL DEFAULT ''`: it is part of the unique key, and MariaDB never matches NULLs there, so every re-store of a no-model row (SOURCE UNAVAILABLE, SKIPPED) used to insert a duplicate. `buildUpsertQuery()` writes `''` for "no model ran" to match. 007 (the knowledge check's columns) is needed only before a `--knowledge-check` sweep or `run-build-cards.js --from-toolsdb --knowledge-check`: unlike 006, its columns are named only on rows the check ran on.

### `--titles-file` follows redirects (read before touching `resolveTitleInfo`)

Reruns re-check an earlier batch by the titles stored in ToolsDB, and articles get renamed in between. `service/wikipedia-pageids.js`'s `resolveTitleInfo()` used to resolve a renamed title to its leftover `#REDIRECT` stub, which has no citations, so the sweep logged `skipped <title> — no_citations` and never checked the article (3 of 1,023 in the November 2026 ruwiki rerun). It now queries with `redirects=1` and returns `{ pageId, revisionId, title, redirectedFrom }`.

- `run-sweep.js --titles-file` checks a redirected title **under the target's title** (REST fetch, `page_title`), logs `sweep: <old> redirects to <new>`, and writes the listed title to the CSV's `redirected_from` column (CSV-only; no ToolsDB column). Two listed titles that land on one article are checked once.
- The coverage check counts a listed title as covered when it appears in `redirected_from`, so `run-checks.js --titles-file` over the original list stays honest without network access. A CSV written before this column existed gets the usual "missing columns" structure warning.
- `run-replay.js` gets the target's page id too, which is the right one: on a rename the page id moves with the article, so it is the page its pinned oldid belongs to.

### Post-run checks (`service/sweep-checks.js`, read before adding a halt-or-record decision)

A sweep now records most failures as rows instead of halting (`retries_exhausted`, `output_budget_exhausted`, `empty_model_response`, `source_too_large`, every dead link), so a degraded run finishes looking normal. The post-run checks are the counterpart: `runSweep()` streams the finished CSV through `createSweepChecker()` and writes `<out>-checks.md`, `-checks.json` and `-review.csv`; a run that finished but failed a check exits **5**. Each check is a past incident written down once — the vanished "Timeline of the 2026 Iran war" (coverage), the source-fetcher crash loop (fetch failures *by cause*, and outage windows across many hosts in row order), TemplateStyles CSS in a ruwiki claim, Cyrillic never sentence-split, English rationales on ruwiki, the 12,000-char truncation rule, US Open draw pages.

- **Row checks vs run checks.** A row check judges one row on its own; its hits are *suspect rows* (up to `SUSPECT_CAP` random examples kept for the review CSV, the full count reported). "Suspect" deliberately isn't "flagged", which everywhere else in `service/` means a NOT SUPPORTED / PARTIALLY SUPPORTED verdict. A run check (fetch failure rate, ERROR share, coverage) only means something as a total.
- **Streams, never loads.** `service/csv-stream.js` is the parser; memory is bounded by distinct articles/hosts/rationales, not rows. Don't route it through `parseCsv()`.
- **Vocabularies are imported, not copied.** Fetch errors are bucketed by `core/worker.js`'s `classifyFetchError()`, beside the code that writes those messages, so rewording one breaks `tests/worker.test.js` instead of silently moving counts between "our fetcher" and "the publisher".
- **`THRESHOLDS` are first guesses**, each set to catch the incident named beside it. Recalibrate by running `service/run-checks.js` over past sweeps' CSVs, not by loosening a test.

### Article selection picks for FUTURE activity, not past activity (read before touching `service/pilot-selection.js`)

The batch mix (`service/run-pick-pilot.js`) used to select for articles being
edited *right now* — recent edit count, with the two largest boosts going to a
recently created page and to editing concentrated in a burst. **That is a
description of a current event, and it is the wrong target.** A batch is
selected, reviewed by volunteers and delivered into suggestion mode days to
weeks later; an article picked *because* it was spiking is, by then, one nobody
is working on. Sports events are the clearest case — a tournament final takes
hundreds of edits in three days and then effectively none, ever — and they, plus
elections, disasters and recent deaths, swept the old ranking.

As of 2026-09-16 the signals are the same and **the signs are inverted**. Burst,
novelty and `{{current}}` are now penalties; the volume term scores the window's
edit count with the burst window's edits *removed*. What earns a slot instead:

| Signal | Term | Why |
|---|---|---|
| **Persistence** | `+50`, the largest | How many of the history window's six months saw any edit. Counting *which buckets were touched* — people coming back — not how many edits each holds. 400 edits in one month and 400 across six are the same number and different articles. |
| **Editor breadth** | `+25`, saturating at 30 | Distinct editors. One prolific editor and thirty occasional ones produce the same count and very different odds of anyone returning. |
| **Sustained volume** | `+12·log2` | The window's count minus the burst window's — what the article does when it is not spiking. |

`{{failed verification}}` (`+35`, with its 40% quota) and the offline-citation
penalty are unchanged.

Two **hard filters** run before an article fetch is spent on a candidate:
`--min-active-buckets` (default 3 of 6 — and an article with *no* measured
history is rejected, never waved through, since that is a page younger than the
window) and event-shaped titles (`--allow-event-titles` disables). The title
filter is not redundant with persistence: a *forthcoming* event is edited
steadily every month of the run-up and looks durable right until it happens.

`EVENT_TITLE_PATTERNS` needs **a year AND occasion vocabulary** — a year prefix
alone is not enough, and treating it as enough is a mistake this filter already
made once. Measured against the two batches picked under the old criteria, 68 of
200 titles carried a year: overwhelmingly fixtures and elections, but a real
minority were open-ended situations that stay live for months (`2026 Yemen
offensives`, `2026-2027 El Nino event`, `2026 Nepal-Tibet floods`, `2026 in the
United Kingdom`). Persistence judges those correctly on its own and the title
rule was overriding it.

So the year is the **guard** and the vocabulary is the **test**: a scheduled
occasion has a date in its name *and* says what kind of occasion it is (`Open`,
`Cup`, `season`, `election`, `Festival`…). The year anchor is what makes those
words safe — it is why `2026 US Open` matches while `US Open`, `Stanley Cup` and
`Monsoon season` do not, and `tests/pilot-selection.test.js` pins that by
asserting no pattern fires on a dateless title. Grow the list with occasion
nouns if it needs growing; never drop the year guard.

The long-run history comes from `buildActivityProfileQuery()` — one conditional
`SUM` per bucket over each candidate's own `(rev_page, rev_timestamp)` range,
chunked 500 ids at a time, like `selectCreationDates()`. It is **not** a second
aggregate over the whole revision table.

Both filters return a *reason string* rather than a boolean, and the runner
tallies them, because the commitment made on the 2026-09-14 volunteer call was
to show how a batch was generated before it ships.

**BLPs get a quota, not a boost.** Participants in the 2026-09-10 enwiki thread
and the 2026-09-14 call asked for biographies of living people in the mix, so
`--blp-share` (default 0.15) reserves slots the way `--flagged-share` always
has — a floor, not a partition, and `allocateWithQuota()` takes an article that
is both flagged and a BLP once. `scoreCandidate()` is untouched: a watched
biography already scores well on persistence and editor breadth, so the quota
is insurance that a few are present rather than a thumb on the scale. If a run
reports more BLPs selected than the quota reserves, the quota never bound.
Membership is `Category:Living people` via `selectCategoryMembership()` —
`enwiki` only in `WIKI_LIVING_PEOPLE_CATEGORIES`, and **`null` rather than a
fallback for any other wiki**, because a wrong category name matches nothing
silently and the run would report a filled mix while reserving nothing. Like
flagged articles, BLPs get their own fetch pass: a reserved slot cannot be
filled by an article that was never fetched.

**`categorylinks` was normalized exactly as `templatelinks` was** — `cl_to` is
gone and the target lives behind `cl_target_id -> lt_id`, so the query joins
`linktarget` like `buildCandidateQuery()` does. Confirmed against `enwiki_p` on
2026-09-17, where the first version (written against `cl_to`) failed with
*"Unknown column 'cl_to' in 'WHERE'"* and discarded a 2000-article base pool
that had already been selected and filtered.

That failure is also why the BLP lookup is the **one degradable query** in
stage 1: it is `.catch()`-ed to a warning and an empty set, while every other
query in the same `Promise.all` still halts the run. A nice-to-have signal
should cost its own reserve when it breaks, not the whole run. `--blp-share 0`
skips the query outright, which is the escape hatch when it is broken.

Note `--blp-share 0` disables it outright — the switch to reach for if the
Legal question Isaac raised on 2026-08-13 (whether BLPs must be excluded from
the sample) comes back as a no.

Rationale, costs and the alternatives rejected (page views, `page_assessments`,
a category blacklist): `docs/design-plans/2026-09-16-selecting-for-future-activity.md`.

### Severity ranking of flagged findings (`run-sweep.js --severity`, userscript setting)

A flagged finding can get a second, separate model call that splits its claim
into subclaims, labels each `supported` / `absent` / `contradicted` (from the
source only) and `central` or not (using article title, section and paragraph
from `core/article-context.js`). `core/severity.js`'s `tierFor()` turns the
labels into `T1` (central contradicted) / `T2` / `T3` (only peripheral detail
missing) / `discounted` (only absences on a truncated source) / `disagreement`
(nothing wrong found: likeliest false positives). BLP (`Category:Living
people`, read from the article HTML) orders findings within a tier.

Three rules to keep if you touch it:
- The verdict prompt is not changed. The severity prompt has its own
  hash-pinned `SEVERITY_PROMPT_VERSION`.
- The model never sees the first-pass verdict, and is never asked whether a
  claim is "probably true".
- Truncation discounts absence, never contradiction. So does a source cited
  for the same claim (an adjacent-citation group) that could not be fetched
  (`unreadSources`, `core/groups.js`'s `hasUnreadSource()`): a subclaim absent
  from what was read may be in the source nobody read. It applies to a group's
  combined finding and to each member judged on its own source alike.

CSV only for now; no ToolsDB columns. Suggested actions are deliberately a
separate, unbuilt module. Design and next steps:
`docs/design-plans/2026-09-24-severity-ranking-for-flagged-claims.md`.

**In the userscript** it is the "Rank problems by severity" setting, **off by
default** (`verifier_severity` in `localStorage`) because it costs a model call
per flagged citation. `core/severity.js` and `core/article-context.js` are in
`scripts/sync-main.js`'s `CORE_ORDER`, and `runSeverityPass()` is the one
sequence both front ends run — the batch's `assessSeverity()` only adds its
halt-on-auth-error policy around it. Two choices to keep:

- **Severity orders the report; it never filters it.** Every flagged card gets
  a badge naming what was found ("Key fact contradicted", "Only a minor detail
  missing") and the subclaims that failed. Article order stays the default;
  "Most serious first" is a sort toggle in the report summary, persisted as
  `verifier_report_sort`. The tiers are not yet validated against human labels,
  and a filter would hide real problems on the strength of an unvalidated
  signal, while a sort only moves them down a list the editor still sees.
- **Ranking is a second phase, after every verdict**, not interleaved. Verdicts
  arrive as fast as they do with the setting off, and cards don't jump while
  being read; the sort applies once, when ranking ends. Only report units are
  ranked (a group with a combined verdict is ranked on that).

The wikitext/plain-text exports and the worker log are unchanged: tiers go
nowhere public until they are validated, and logging them needs the Worker to
accept new fields.

### The lead check (`core/lead.js`, `core/lead-check.js`; `run-sweep.js --lead-check`, userscript setting)

A lead summarizes the body, so per WP:LEADCITE a lead statement needs no
citation of its own when the body covers it. The tool treated lead citations
like any other: a lead citation got credited with the uncited summary around
it (a false PARTIALLY / NOT SUPPORTED), and uncited lead text was never checked.
Now there are two independent checks and one presentation rule:

- **Citation checks are unchanged**, in the lead too, at the user's claim scope.
- **The lead check**: every lead sentence (lead-prose `<p>`s, not the infobox)
  against the article body (`articleBody()`: later sections, minus reference
  lists, navigation and appendix sections, under `== Heading ==` lines). A few
  sentences per call, the body sent with each. Its own prompt with a
  hash-pinned `LEAD_PROMPT_VERSION`; the verdict vocabulary is the same, and
  `omission` means "not covered in the body". A sentence failing both checks
  is reported by both, on purpose: the fixes differ (a better source; content
  added to the body).
- **Demotion**: in lead prose, a citation's PARTIALLY SUPPORTED or NOT
  SUPPORTED / omission verdict is set aside (`isLeadDemotedVerdict()`).
  Crediting a citation with the summary around it always comes back as one of
  those, never as a contradiction. Set-aside verdicts are kept and shown
  apart: out of the userscript's counts, filters, severity ranking and exports;
  in the batch, `lead_demoted = 1`, left out of the clean CSV and the severity
  pass, never published.

Rules to keep if you touch it:

- **The lead is never part of the body text.** Every lead sentence would
  support itself. `tests/lead.test.js` pins it.
- **Demotion only where a lead check runs.** An article with no headings has
  no body, so it gets neither. Demoting without a lead check hides a real
  failure with nothing to report it instead.
- **A contradiction is never demoted**, the same rule as truncation in the
  severity pass.
- **A footnote list never makes a section an appendix.** Short articles put
  `{{reflist}}` under their last content section; the first version dropped
  such sections and reported their facts as missing from the body. Only the
  heading names (`LEAD_APPENDIX_HEADINGS`, five languages) and a bibliography
  (`.refbegin`) holding nearly all of a section do.
- **`runLeadCheck()` absorbs two failures itself**, because both depend on how
  much is asked at once: an answer that ran out of output budget is retried
  as two calls of half the sentences (it happens on reasoning models at 4 per
  call), and a prompt too long for the model is retried with the body halved
  (`body_truncated`: absence discounted, contradiction not). Everything else
  goes to the caller's `onChunkError`: the sweep's transient-failure policy, or
  "record and carry on" in the userscript.
- **Batch rows**: `check_kind = lead_body`, the sentence as `claim_text`,
  `source_url` = `index.php?curid=<page_id>` (by page, so a re-sweep updates
  in place, and never colliding with a citation row in `uniq_finding`), and
  `body_section`; citation rows get `in_lead` and `lead_demoted`. The post-run
  checks key lead rows by sentence, keep them out of the fetch statistics and
  the severity expectation, and sample them (and demoted citations) in strata
  of their own.
- **In the userscript it is on by default** (`verifier_lead_check`), because it
  costs a few calls per Verify All, not one per citation. Lead results are
  **not logged**: the Worker has no field to tell a lead sentence from a
  citation.
- **In the report it is a section above the citations**, with the same header
  as theirs, and closed: its results arriving never move the citation rows.
  Open, it holds its rows, the covered sentences and the set-aside citations.
  It runs only as part of Verify All: the main view's separate "Check the
  lead against the body" button was removed (2026-11-11).
  See "The report view" below.
- **Not yet validated.** `benchmark/dataset_lead.json` (separate from
  `dataset.json`, like WiCE) is built by `npm run lead:extract`; its labels are
  for people to make.

Design, prototype numbers and the alternatives rejected:
`docs/design-plans/2026-10-22-lead-checks.md`.

### Uncited text is checked against the model's knowledge (`run-sweep.js --uncited-check`, userscript setting; read before touching `core/uncited*.js`)

Every prose sentence is checked by exactly one thing: its citation's source if
a citation follows it in its paragraph, the body if it is in the lead (the lead
check, `core/lead-check.js`), and otherwise the model's general knowledge
(`core/uncited-check.js`). Three rules to keep:

- **"Cited" is fixed by the page, never by the claim scope.** A sentence is
  cited when a marker sits in it or anywhere after it in its paragraph
  (`core/uncited.js`). A rule that moved with the scope setting is what the
  lead check's first draft dropped, and it couldn't be cached per revision.
- **The check reports exceptions, not verdicts.** The model is asked which
  statements it has a specific reason to doubt, "none" is the expected answer,
  and only findings (plus ERROR rows for unchecked sentences) become rows:
  NOT SUPPORTED / `doubtful`, `check_kind = uncited`, at most 3 per article.
  Don't add "not flagged" rows: the model never judged those sentences.
- **The action is always "find a source".** The model's idea of the right value
  stays in its comment and is never offered as an edit.

The lead is left out whenever the article has a body, so with the lead check
off (the setting, or no `--lead-check`) uncited lead sentences are checked by
nothing. A known gap, listed in the design doc.

On the 2026-10-23 smoke test (9 injected errors), Qwen3.6-27B caught 8 with 5
false flags, while gpt-oss-20b (the userscript's default until #389) caught 7
with 14.
Every finding from both models was `high`, so confidence doesn't rank anything
yet.

**In the userscript it is off by default** (`verifier_uncited_check`). Its
model follows the sidebar's provider (`uncitedModelFor()` in
`core/uncited-check.js`): a provider that needs the editor's own key keeps
its own model, and every free provider gets Lift Wing Qwen3.8
(`UNCITED_FREE_PROVIDER`), never gpt-oss-20b. On the 2026-11-20 re-run
Qwen3.8 caught 8 of 9 injected errors with no false flag; GLM 5.2 caught 9
with one, not enough to spend the shared HF credits on. The batch uses its
`--provider`. Like the lead check it is a phase of Verify All, its calls go
into the confirmation's time estimate, and its findings are a closed
`.sv-section` above the citations, made of `findingHtml()` rows. Its one
action of its own is a quiet link in its setting's note, "Run only this check
on this article" (`verifyAllCitations({ uncitedOnly: true })`), which runs it
whatever the setting says; it is for looking at the check, so keep it off the
main view. The section ends with counts (`uncitedSentences()`'s `stats`: what
was read, cited, left out; then calls, failures, flagged, shown) and a folded
list of the sentences sent, and each run logs its calls' prompts and raw
answers to the browser console (`logUncitedRun()`). They are not counted in the summary, not in the
wikitext/plain-text exports, and not logged. Keep them out of all three until
the evaluation set exists. Design, gaps and the evaluation
plan: `docs/design-plans/2026-10-23-uncited-text-check.md`.

### The knowledge check: the uncited check's prompt on flagged citations (`core/knowledge-check.js`; read before touching it)

`runKnowledgeCheck()` asks the uncited check's model, with the uncited
check's prompt (`UNCITED_PROMPT_VERSION` u2, worded to be true of cited
statements too), whether it doubts a flagged citation's claim. It runs behind
opt-in switches only: `run-sweep.js --knowledge-check` (columns
`knowledge_check` / `_confidence` / `_comment` / `_prompt_version`; migration
007), `run-build-cards.js --knowledge-check` (deals only doubted cards), and
the userscript's `verifier_knowledge_check` (off; a quiet "?" beside the
row's details toggle, first within its tier under "Most serious first").
Rules to keep:

- **Doubts, not truths.** The outcome is `doubted` / `not_doubted` / `error`.
  `not_doubted` covers "probably true" and "no idea" together: never label,
  rank or filter anything as true on it.
- **Blind.** The model sees the claim, the title, the opening and the
  paragraph before the claim. Never the source, the first verdict or its
  rationale; tests in `knowledge-check`, `run-sweep`, `run-build-cards` and
  `knowledge_ui` fail if one leaks.
- **Routes, never fixes.** The model's comment may show in the userscript's
  details; it is never an edit and never on a Fact Hunt card.
- **A sign, not a label, and a tiebreak, not a tier.** A doubted row gets a
  `?` at the end of its head line, away from the verdict (it doubts the claim,
  not the verdict), with the explanation as its tooltip. No "Likely wrong":
  the doubt is unchecked, and on the labelled ruwiki rows it was wrong as often
  as right. In `compareSeverity()` it sorts a finding first *within* its tier,
  before BLP, and never over a more serious tier: the tier rests on the
  source, which an editor can read.
- **Its own calls.** Flagged claims are not mixed into an article's uncited
  sentences, so the 3-reports-per-call limit isn't shared between them.
- **The knowledge columns are named only on a row the check ran on**
  (`buildUpsertQuery()`), so a sweep without the flag never needs 007.

The gates in the design doc did not pass on 2026-11-27: on Qwen3.8 the
check promoted 1 of 25 genuine ruwiki contradictions, and `u2` vs `u1` on the
rebuilt smoke test was within run-to-run noise but under the gate's bar for
both. Read `docs/design-plans/2026-11-27-knowledge-check-for-flagged-claims.md`
§ What the gates found before turning any of it on by default.

## Feedback loop (`feedback-loop/`, read before touching it)

Editor ratings in Neon become confirmed regression rows in
`benchmark/dataset_field.json`, and the verification log becomes a daily trend.
Operating notes and setup: `feedback-loop/README.md`. Design:
`docs/design-plans/2026-11-15-feedback-loop.md`. Four workflows:

- `feedback-triage.yml` (nightly) re-reads newly rated checks with an independent model and commits them to the field set on `main`. Agreed labels are accepted as they land. A disagreement gets a tiebreak reading by GLM (tf-llm-router, no key). The rest stay unresolved, out of scoring.
- `feedback-digest.yml` (weekly) opens one issue with three accepted labels to spot-check and the three unresolved rows a decision helps most; `feedback-commands.yml` applies the owner's one-line replies (`a1b2c3d4 ok`, `a1b2c3d4 not supported`, `a1b2c3d4 drop`).
- `feedback-monitor.yml` (daily) keeps one issue current, and comments only when the set of alerts changes.
- `feedback-fix-proposer.yml` (weekly) takes the commonest confirmed cause (`proposer.js`), has headless Claude Code draft a fix, benchmarks before and after with the production model, and opens a PR only if the pre-registered `GATE` passes.

Rules the code depends on:

- **`client_id` never leaves `sql/cases.sql`.** It is used there for rater counts and rating speed only; the field set is committed publicly, and a stable token would link one person's ratings across articles. A test fails if it reaches a case.
- **The blind call sees the claim and the source, nothing else.** No tool verdict, no editor feedback: its independence is what makes agreement with the editor evidence. A test fails if either leaks into its prompt.
- **Labels are decided by `proposeLabel()`, never by a model.** *Agreed* requires the editor and the blind reading to match and the evidence to verify with `core/quote.js`. *Majority* needs the tiebreak on the editor's side. Anything else is unresolved.
- **The tiebreak never labels against the editor.** Two models agreeing against an editor stay unresolved: a habit models share is what the field set is for. Its reading is blind like the first, and its labels are spot-checked like agreed ones.
- **The owner's weekly share is fixed, not the backlog.** `SPOT_CHECK_SIZE` + `DECISIONS_PER_DIGEST` (3 + 3) items, picked by `decisionValue()`. Unresolved means out of scoring, never owed: don't add a "waiting for a decision" count or a list of the oldest rows back to the digest. (2026-12-20: the old digest had grown to 237 rows waiting.)
- **A row the owner edited is never overwritten** (`isOwnerDecided()`), even with `--retriage`.
- **Rows are never deleted.** A missing check id looks untriaged and would be read again; `drop` leaves a marker (`excluded_reason: 'dropped by the owner'`).
- **Auto-accept answers to the spot-checks.** Two wrong labels in the owner's last ten pause it (`autoAcceptState()`), and agreed rows are then held like the rest. Don't add a path that accepts a label around that check.
- **Only the repository owner's comments are applied**, and the comment body reaches `digest.js` through an environment variable, never interpolated into a shell command.
- **Each rationale pattern is written once**, in `causes.js`, in regex syntax JS and Postgres share; `causeSql()` compiles it for the monitor. Don't copy a pattern into SQL by hand.
- **The field set is never pooled with `dataset.json`**: its rows were chosen by disagreement.
- **`GATE` in `proposer.js` is fixed before an attempt, never tuned to let one through.** Loosening it for a particular proposal makes the gate meaningless.
- **The proposer's agent never sees its held-out cases and never touches the judge.** It works on a field set without the cause's newest quarter, and an attempt that edits `benchmark/`, `feedback-loop/` or `.github/` is discarded. It has no network, git or GitHub access; the workflow opens the PR, and merging is the owner's.
- Database access is `psql` in the workflows (a read-only role, `NEON_LOOP_DATABASE_URL`); the Node code reads and writes files and needs no driver.

## Development Workflow

- **Tests:** `node --test` via `npm test` from the repo root, runs everything in `tests/**/*.test.js`. New helpers should get a sibling `*.test.js` file. Behavioral validation also goes through the benchmark suite against the human-labeled citation dataset.
- **No test/build CI** is wired up. The GitHub Actions workflows are scheduled jobs (talk-page scraper, edit-log sweep, feedback triage and monitor), plus `feedback-commands.yml`, which applies the owner's replies on feedback digest issues.
- **No linter** configured
- **Branching:** Feature branches off `main`, merged via pull requests
- **Deployment:** Deployed as a Wikipedia User Script (`User:Alaexis/AI_Source_Verification`) with USync for auto-updates

## Important Constraints

- `main.js` runs in the Wikipedia browser context — no Node.js APIs, no ES modules, no npm packages
- All external fetches must go through the CORS proxy
- OOUI components must be loaded via `mw.loader.using()` before use
- API keys are stored in `localStorage`, never hardcoded
- The system prompt contains carefully tuned few-shot examples — changes affect benchmark accuracy
- Claim extraction uses "between citations" logic by design (not full sentences) for precision
- `extractClaimText(refElement, { scope })` (`core/claim.js`) supports two claim scopes. `scope: 'paragraph'` (the default, used by `main.js` and the CLI/benchmark) is the full "between citations" span, which can include multiple sentences when the previous citation is more than one sentence back. `scope: 'sentence'` narrows that span to only its final sentence (via `lastSentence()`) — `core/citations.js`'s `collectCitations(root, { claimScope })` threads this through, and `service/claim-extractor.js`'s `processArticle()` defaults `claimScope` to `'sentence'` for the batch pipeline. This matters because in an unattended batch run, a multi-sentence claim where only the first sentence lacks support reads as a false NOT SUPPORTED on the whole span — there's no editor present to notice that only part of the claim is a "citation needed" case, not an "unsupported" one. The interactive userscript defaults to paragraph scope, where a human reads the full claim and isn't misled by that ambiguity — but it also exposes a "Claim scope" setting (Settings panel, persisted to `localStorage` as `verifier_claim_scope`) letting an editor switch to sentence scope for both single-citation checks and "Verify All Citations", for the same false-positive reason batch mode defaults to it.

### The report view (read before adding a check, a field or a style to the report)

Verify All's report kept growing a new block per feature: severity added a
badge and a subclaim list to every card, the lead check a section of its own,
and the uncited-text check (`claude/article-accuracy-model-checks-6babki`) a
third, each with its own text styles and colours. It was rebuilt (2026-11-10)
from three pieces, and a new check reuses all of them:

- **The bar** (`#verifier-report-bar`). While a run is going: what it is doing,
  a thin progress line and Stop. After: Back and a Copy report menu (Wikitext,
  Plain text). **The report view holds no run buttons.** Back returns to the
  main view, where Verify All Citations is, with "Back to Report" beside
  it. (Before this there was no way out of
  a report at all: `showSingleCitationView()` was never called.)
- **One section per check** (`.sv-section`, a `<details>`): a chevron, the
  check's name and a few words of status, then its rows. The citations'
  section also holds the distribution bar, the filter chips and, on a
  severity-ranked report, the sort order. The lead's section sits above it and
  starts closed, so its results arriving never move the citation rows.
- **One row per finding** (`findingHtml()`): a head line (reference, verdict,
  then a few quiet words such as the reason and the severity label), the claim
  on one line and the model's comment on three. Everything else is in its
  **details**, opened by a click: the full claim and comment, the quote, the
  failing subclaims, caveats (a truncated source), and the links (Edit
  section, the source by its host, Was this right?). A group is one row whose
  details list its sources as rows. **A new field goes in the details, not on
  every closed row.**

Rules to keep:

- **One type scale.** In the report: 13px and 12px, weights 400 and 600,
  upright, and three text colours (ink, `--sv-ink-4` for everything
  secondary, the accent for what can be clicked). No italics, small capitals
  or third size. `tests/styles.test.js` fails on any other value.
- **A verdict's colour appears once per row**, as its stripe, plus the
  distribution bar and the chips' dots that are its legend. Not a tinted pill,
  coloured text or a coloured border as well: that is what made the report
  look like it had more colours than it does. Also tested.
- **Totals are said once.** A finished run has no "Completed" line: the
  section's status says what was checked (or where a stopped run stopped), the
  chips count the verdicts, a note at the end of the list counts the rows the
  filters hide, and the footer has the revision, tokens and time taken.
- **The sidebar is the report's only scroll area.** The citation list used to
  have its own 50vh scrollbar with the lead section under it, so the wheel
  moved whichever was under the pointer and ran on past the list into the
  lead section. `tests/styles.test.js` fails if anything in the report scrolls
  on its own again, a quote in a row included.
- **Opening a row shows its citation in the article**, with exactly the
  claim's words highlighted; closing it doesn't. An open row closes only from
  its head line, so its text can be read and selected. **One row is open at a
  time**: opening one closes any other, except the group it belongs to.
- **The highlight is the claim, not the paragraph** (`highlightClaim()`, in
  both views). It paints the span `core/claim.js`'s `claimBounds()` names, the
  same one `extractClaimText()` reads (narrowed to the last sentence under
  sentence scope), with the CSS Custom Highlight API, so the article's markup
  is never touched. Where that API is missing or the words can't be found,
  the whole paragraph is highlighted, as before.
- **Shared markup is restyled, not forked.** The quote, the subclaim list and
  the feedback controls are the single check's own (`quoteHtml()`,
  `severitySubclaimsHtml()`, `buildFeedbackControls()`); rules scoped to
  `#verifier-report-view` bring them onto the report's type scale.

The single-check view (a citation clicked in the article) is unchanged.

### Saved reports (`core/saved-reports.js`, `core/report-store.js`; read before touching them)

Leaving the page used to lose a Verify All report. Now every run's wikitext and
plain-text exports are kept in the browser (IndexedDB, `sourceVerifierReports`)
as the run goes, and the main view lists this article's reports under
"Previous reports", each with the report bar's own **Copy report ▾** menu. This
is phase 1 of `docs/design-plans/2026-12-11-saved-reports.md`; phase 2 (the
full report reopened as a snapshot) is designed, not built. Rules to keep:

- **Always on: no setting, no Clear button.** The owner's decision (2026-12-11). Retention bounds the store: one report per revision of an article (a finished or stopped run replaces earlier ones of its revision; an interrupted one never does), the 5 newest revisions per article, 50 reports, 90 days, 20 MB per wiki.
- **Copy report does the same thing everywhere**: the text goes to the clipboard. Don't make a saved report's Wikitext open a tab: the same word would mean two things.
- **Store the exports, never source text or rows as data.** A record is the two strings plus what the list line needs. Rows as data are phase 2, with its own schema.
- **Every storage call resolves.** A missing store (a private window, blocked site data) saves nothing, silently; a store that refuses a write gets one notice per run. A failure costs the saved copy, never the live report.
- **Mid-run saves say "Interrupted after …"**: `savedReportTexts()` sets `reportStopped` to `{ done, total, interrupted: true }` for the length of the export call and restores it. The run's last save replaces that text.
- **A running record is never replaced or evicted.** A run holds a Web Lock (`savedRunLockName()`) while it goes; without the Locks API, a write in the last 10 minutes counts as alive. A record from a newer schema is never shown, replaced or evicted.
- **Saved reports are not logged** and are not on the wiki. `core/` is a published interface; both modules are in `CORE_ORDER` and are additions only.

### Sentence splitting differs between the batch and the userscript (read before touching `lastSentence`)

Sentence scope narrows a claim to its last sentence, and "where does a sentence start" is decided differently per front end, on purpose:

- **Batch pipeline** — `service/sentences.js` wraps [sentencex](https://github.com/wikimedia/sentencex) (Wikimedia's MIT segmenter, per-language abbreviation lists for ~244 languages), injected via `processArticle({ langCode })` → `collectCitations({ splitLastSentence })` → `extractClaimText({ splitLastSentence })`. The runners pass `langCodeForWiki(opts.wiki)`. It keeps `А. С. Пушкин`, `в 1837 г. Пушкин`, `ул. Ленина` and `Dr. Smith` whole.
- **Userscript / CLI / benchmark** — `core/claim.js`'s `splitSentences()` (and `lastSentence()`, built on it): split after `.!?…` (and any closing quotes or brackets) when the next character is any uppercase letter (`\p{Lu}`, so Cyrillic and Greek count), a digit or an opening quote — except after an initial or any single letter (`J. R. R. Tolkien`, `А. С. Пушкин`, `г.`), a dotted run (`U.S.`, `e.g.`, `J.-C.`), a listed abbreviation for the five sidebar languages (`SENTENCE_ABBREVIATIONS`: `Dr.`, `No.`, `v.`, `ул.`…), a spaced elision (` ... `), or inside a quotation that closes. Until 2026-10-23 it had none of those exceptions; measured against sentencex on 2,175 enwiki claims, that cut 87 last sentences short, often losing the claim's subject or speaker. With them it cuts none short, and the 10 remaining disagreements are mostly sentencex's own errors. The exceptions err toward joining two sentences, never toward a sentence without its subject. sentencex stays in the batch because its lists cover ~244 languages, not five.

sentencex is a native Node module and cannot go into `core/` (which is inlined into `main.js`), which is why it is injected rather than imported. Its `package.json` says Node ≥ 20; it has been run on Node 18.20 (Toolforge's `node18` image) and passes, with only an `EBADENGINE` warning at install.

### A claim is only ever text before its citation (read before touching `extractClaimText`'s short-claim handling)

`extractClaimText()` used to replace a claim under `MIN_CLAIM_LENGTH` (10 chars) with the **whole container's text** — a rule present since the first commit. In a list item like `R. Sankar[9] - former Chief Minister of Kerala. First Congress leader …` that pulled in everything *after* `[9]`, and once sentence scope landed (2026-08-24) the batch pipeline kept only the last sentence — the one furthest from the citation. That fallback is gone. A claim too short to check is now **kept and flagged, never widened or silently dropped**:

- `collectCitations()` sets `skipReason: 'claim_too_short'` (`CLAIM_TOO_SHORT`, `isClaimTooShort()` in `core/claim.js`) instead of discarding the citation.
- The batch pipeline doesn't fetch its source, and `service/verifier.js` returns `verdict: 'SKIPPED'` (`SKIPPED_VERDICT`, `core/verdicts.js`) with `reason_type: 'claim_too_short'` and no model call, so it is a CSV row you can filter on. A group sharing such a claim is skipped too.
- The userscript shows a "Skipped" card and summary chip in Verify All (no fetch, no model call, no log row), and a status message on a single click. The CLI exits 5.

`SKIPPED` is a pipeline outcome like `ERROR`, deliberately outside `VERDICTS` / `VERDICT_LIST`, so benchmark scoring never sees it.

### Claim extraction must not use DOM Range (read before touching `core/claim.js`)

`core/claim.js` walks the DOM directly (`textBetween`) to get the text between
two citation markers. The obvious implementation — a `Range` with
`setStartAfter` / `setEndBefore` / `toString()` — is what it used to do, and it
is a trap: **under JSDOM, every Range boundary comparison is O(document).**
jsdom's `isFollowing(a, b)` walks forward from `b` through the rest of the
document looking for `a`, so when `a` precedes `b` it scans to the end of the
page and returns false. `Range.toString()` runs that twice per text node, and
`setStart`/`setEnd` run it too.

Claim extraction calls this once per citation plus once per adjacent pair, so
the cost was **quadratic in article length**. Measured on Parsoid-shaped HTML:

| Citations | HTML | Range-based | Walk-based |
|---|---|---|---|
| 240 | 110 KB | 1.3 s | 18 ms |
| 480 | 220 KB | 6.0 s | 35 ms |
| 960 | 440 KB | 40.2 s | 67 ms |

A browser hides this completely — `Range` is native there, and the userscript
only ever handles one article — which is why the cost only appeared once the
same code was reused by the benchmark and the Toolforge batch runner.

Two tests in `tests/claim.test.js` pin it: one stubs `document.createRange()` to
throw (structural, deterministic), and one asserts per-citation cost stays flat
as the article grows 8× (catches any other O(document) step). Both fail against
the old implementation.

The remaining per-article cost is JSDOM parsing plus URL resolution, both
linear. If extraction needs to get faster again, that is where to look — not
here.

### Batch pipeline parses with `JSDOM.fragment()`, not `new JSDOM(html).window` (read before touching `parseHtml` or `core/citations.js`'s root handling)

`service/run-extract.js`, `service/ia-load-test.js`, and `service/run-sweep.js`
all parse article HTML with `JSDOM.fragment(html)` rather than
`new JSDOM(html).window.document`. This is deliberate, and going back to
`new JSDOM()` in a loop will OOM a batch run:

Constructing a full `Window`/browsing context (CSSOM, timers, navigator, the
works) retains several MB per article that `global.gc()` never reclaims —
measured at **~5.6 MB/article, growing perfectly linearly with no plateau**,
confirmed identical whether or not `.window.close()` is called, and confirmed
to reproduce with zero application code involved (bare `new JSDOM(html)` in a
loop, discarding the result, still leaks at the same rate). `JSDOM.fragment()`
skips building a `Window` entirely and measured flat (~0.07 MB/article,
noise) on the same workload — that's the actual fix, not anything in
`core/claim.js` or `core/citations.js`. At a few hundred articles in one
process, `new JSDOM()` is a multi-GB leak; Toolforge job pods don't have
that.

This is *why* `collectCitations(root)` (`core/citations.js`) resolves its
`doc` with `typeof root.getElementById === 'function' ? root : root.ownerDocument`
rather than the simpler `root.ownerDocument || root` it used to have. A
`DocumentFragment`'s `.ownerDocument` is a separate, empty shell document —
the fragment's own content was never attached to it — so
`fragment.ownerDocument.getElementById(id)` silently returns `null` for an id
that's right there in the fragment, which breaks URL and page-number
resolution (both look up the footnote by id from the inline citation marker).
Calling `getElementById` on the fragment itself works correctly; a
`DocumentFragment` supports it directly, same as `Document` does — only a
plain `Element` root (the userscript's `#mw-content-text` case) lacks it and
needs `.ownerDocument`. The `typeof` check dispatches correctly for all three
root shapes `collectCitations` is ever called with.

A fragment has a second cost: JSDOM keeps no id index for it, so its
`getElementById` walks the whole article on every call. `collectCitations()`
therefore builds its own index for a fragment (`indexById()`), and reads each
footnote once however many markers cite it. Without the two, a 6,019-citation
list ran the 2 GiB nightly pick out of memory (2026-12-26).

`tests/citations.test.js` pins a `JSDOM.fragment()` root resolving URL and
page number correctly — it fails against the old `root.ownerDocument || root`
logic (returns 0 citations found, silently, not an error) and passes against
the current one.

The userscript (`main.js`) is unaffected: it only ever processes the one
article it's running inside, in a real browser where the `new JSDOM()` leak
doesn't apply and `#mw-content-text` is always an `Element` root, not a
`Document` or `DocumentFragment`.

### Benchmark row_id fragility (read before reordering the CSV)

`extract_dataset.js` derives each row's stable id as `row_<csv_line>`, where `csv_line` is the line number in `Benchmarking_data_Citations.csv` (`_rowIndex = index + 2`, accounting for the header). Two consequences a future regenerate must handle:

1. **Any CSV reorder shifts every id at or after the insertion point.** Inserting a row at line 50 shifts every row 50+ by +1 in `dataset.json`. Removing a blank/empty line does the same in reverse.
2. **`results.json` (and any other artifact storing `entry_id`) is NOT automatically remapped** when `dataset.json` is regenerated. The entries keep their old ids and silently misalign with the new dataset.

When you regenerate `dataset.json` after a CSV reorder, you must also walk `results.json` and update each entry's `entry_id` to the new value. The 2026-05-01 `a4973d7` regenerate caught the v3 +33 shift but missed a parallel −1 shift on the v1 rows around the v2 insertion boundary — the resulting misalignment was found two weeks later (rows 75/76/77 in `results.json` had content from what is now rows 74/75/76 in `dataset.json`). A content-based audit (match the entry's `comments` against current `claim_text` candidates) is reliable for catching this.

A stable-id refactor (content hash, or a CSV-supplied id column independent of line number) would eliminate the class of bug entirely.

### Source quotes are verified before they are shown (read before touching quote display)

The model returns a `source_quote` field alongside its verdict — the passage
from the source that supports or contradicts the claim. **It is not trusted.**
`core/quote.js` looks the quote up in the source text the model was shown.
**Renderers display `verifiedText`, never `quote`** — the former is only the
part actually located, so every character on screen came from the source.

| Status | Meaning | Shown? |
| --- | --- | --- |
| `exact` / `normalized` | Found in the source (the second after folding case, quote style, dashes, hyphenation, whitespace) | Yes, whole |
| `partial` | Some ellipsis-joined fragments found, others not | Yes — the found fragments, ellipsis-joined |
| `not-found` | Not in the source: paraphrased or invented | Nothing rendered |
| `too-short` | Below the evidence threshold (12 normalized chars) | Nothing rendered |
| `empty` | No quote offered — correct for omission and SOURCE UNAVAILABLE | Nothing rendered |
| `no-source` | No source text available to check against | Nothing rendered |

**The panel never warns about a quote it could not locate — it just says
nothing.** A warning there would imply the verdict is less trustworthy, and
that is a claim no one has measured: a model that paraphrases instead of
copying may be judging perfectly well, and steering an editor away from a
correct verdict is a real cost paid for a speculative benefit. A partial match
is presented identically to a full one, because the block makes exactly one
promise — *this text is in the source* — and it holds either way.

`npm run analyze` reports verdict accuracy split by whether the quote verified,
with the gap between them. If that gap turns out to be large, the warning has
earned its place and can come back; until then it stays out.

`QUOTE_STATUSES` / `QUOTE_STATUS_LIST` in `core/quote.js` are the source of
truth for that vocabulary. It is **not** client-only: `quote_status` is written
to Neon, and the Worker (`alex-o-748/public-ai-proxy`, `src/index.js`)
validates it against a hardcoded copy, storing `NULL` for anything unrecognized.
Adding a status is therefore a two-repo change; `tests/quote.test.js` pins the
list so it can't be done by accident.

Normalization also folds PDF ligatures (via NFKC), the modifier-letter
apostrophe, and a trailing `[.,;:]` the model added when closing a quotation —
in the last case `verifiedText` carries the *trimmed* form, so what is shown is
still exactly what the source contains. Three artifacts stay deliberately
unmatched, with tests pinning them: letter-spaced headings, words split by an
inline tag (`Kille<em>brew</em>` → `Kille brew` — fix that in the proxy, not
here), and bracketed insertions like `[sic]`. All three would need
space-insensitive or content-removing matching, under which unrelated passages
start matching.

Matching is normalized but **not** fuzzy: no edit distance, no token overlap.
The design accepts missing some genuine quotes in exchange for never showing a
fabricated one. If you loosen this, you are trading away the property the
feature exists for.

Normalization decodes HTML entities before folding characters. The CORS
proxy's `extractText()` decodes only `&nbsp; &amp; &lt; &gt;`, so a WordPress
source reaches the model as `the mall&#8217;s` — and the model, reading that as
an apostrophe, quotes it back decoded. Comparing the raw entity against the
character it denotes is a false mismatch, so both sides are decoded first.
(The proxy is the better place to fix this, since the model shouldn't be
reading entities either; the client-side decode is what makes verification
correct regardless of who extracted the text.)

Normalization also folds a hyphen followed by whitespace (`-\s+` → `-`). PDF and OCR
text layers break words across lines and leave the hyphen behind
(`school-\nlike`), and a model copying such a passage repairs some of them and
not others *within one quote* — which is what made a real NRHP-sourced check
come back `partial` with nothing displayed. The fold is symmetric, so it can
only make a genuine quote match.

Two fields differ in a way that matters: `found` decides the verdict, `located`
records whether a fragment was really seen. They diverge only for fragments too
short to judge, which are forgiven but must never reach `verifiedText`.

`quoteExpectedFor(verdict, reasonType)` decides whether a missing or
unverifiable quote is worth flagging: omission and SOURCE UNAVAILABLE verdicts
have nothing to quote, so a stray quote there is ignored rather than warned
about.

**It also decides whether a located quote is shown at all** (`displayedQuote()`,
since `PROMPT_VERSION` v4). v4 puts `source_quote` first in the JSON, so the
model quotes before it decides. On an omission it then often quotes a passage
that is in the source but proves nothing: Qwen3.8 did on ~90% of its NOT
SUPPORTED verdicts, nearly all labelled `omission`
(`docs/quote-first-benchmark-2026-11-17.md`). Under a NOT SUPPORTED verdict
such a block reads as the passage refuting the claim. So `buildQuoteView()`'s
`display`, `verifyCitation()`'s `quoteDisplay` and the CLI's quote line are
empty for those verdicts, while the log and the batch CSV still record the
quote and its status. Don't drop the gate without moving the quote back after
the verdict.

The **verification log is the exception**: `logVerification()` records
`source_quote` and `quote_status` on every row regardless of outcome. The UI
hides an unverified quote because showing it would mislead an editor; the log
keeps it because a `not-found` row is precisely the one worth inspecting later.
Don't "tidy" this into dropping unverified quotes at the log boundary — that
would delete the signal the column exists to carry.

Quoted source text is arbitrary web prose. It goes through `escapeHtml()` into
the panel and `escapeWikitableCell()` (pipes, braces, newlines) into a
wikitable — never raw.

Rationale and the outstanding benchmark re-run: `docs/design-plans/2026-08-04-source-quote-extraction.md`.

### Versions: a verdict change is a new major (read before changing a prompt or the default model)

Every merge to `main` reaches every user through USync, so editors can pin a named version (`CHANGELOG.md`, by wiki revision id). `core/release.js` holds `SCRIPT_VERSION` (`MAJOR.MINOR`) and `RELEASES`. **Major** = the same citation can get a different verdict: `PROMPT_VERSION`, `DEFAULT_PROVIDER` or its model changed. **Minor** = anything else users see, including the lead/severity/uncited prompts. `tests/release.test.js` fails if the newest entry doesn't match what the script ships, if a verdict change kept its major, or if a released entry was edited, so a prompt bump needs a release entry in the same PR. Procedure: "Releasing a version" in `CHANGELOG.md`. The version is in Settings, the console, both copied-report formats (so saved reports too) and the talk-page comment's verdict line; it is **not** logged yet (the Worker would need a `script_version` field).

### UI localization — every user-facing string goes through `this.t()`

The sidebar UI is localized (currently French, Spanish, Russian, Hebrew, Dutch, Polish, Persian and Italian); the LLM prompts in `core/prompts.js` stay English, because the few-shot examples are tuned against the benchmark. The message tables and detection functions below live in `core/i18n.js` (inlined into `main.js` by `scripts/sync-main.js` like every other `core/` module):

| Piece | Holds |
|-------|-------|
| `FR_MESSAGES` / `ES_MESSAGES` / `RU_MESSAGES` / `HE_MESSAGES` / `NL_MESSAGES` / `PL_MESSAGES` | Translations, keyed by the **English source string** |
| `MESSAGES` / `PROMPT_LANGUAGES` | Registry of language code → table, and → the language's name as given to the LLM |
| `detectUiLang()` | Maps `wgContentLanguage` (then `wgUserLanguage`) to a registry key, else `'en'` |
| `detectArticleLangCode()` | The wiki's raw content-language code, unrestricted to `MESSAGES` keys — feeds `localizeSystemPrompt()` only |
| `RTL_LANGS` / `detectDockSide()` | Right-to-left UI languages (sets the sidebar's `dir`), and which screen edge the panel docks to (from `<html dir>`) — see "Right-to-left" below |

`this.t('Verify Claim')` looks the string up in the active table and falls back to the English key, so a missing translation degrades to English rather than showing a key. Interpolate with `{name}` placeholders: `this.t('Set {name} API Key', { name })`.

**Numbers:** pass a quantity to `t()` as a number, and it is written in the UI language's digits and grouping (`this.formatNumber()`, used directly for numbers shown outside `t()`). Don't call `toLocaleString()` first: that follows the browser's locale, not the wiki's. Pass identifiers (revision ids, versions, HTTP statuses) as strings, or they get grouped (`45,421,766`).

**To add a user-facing string:** wrap it in `this.t()` and add it to *every* table. **To add a language:** in `core/i18n.js`, write its table and register it in `MESSAGES` and `PROMPT_LANGUAGES` (also `core/prompts.js`'s `COMMENT_LANGUAGE_NAMES`), then `npm run build`; `detectUiLang()` and `localizeSystemPrompt()` pick it up with no further wiring. A right-to-left language also goes in `RTL_LANGS`.

**LLM comment language is not gated on a full UI translation.** `localizeSystemPrompt()` names the language explicitly for `fr`/`es` (via `PROMPT_LANGUAGES`, matching the sidebar), but for any other non-English wiki — one with no `MESSAGES` table at all — it falls back to a generic "write in the same language as the claim and source text" directive driven by `detectArticleLangCode()`. So a claim checked on, say, de.wikipedia gets German comments even though the sidebar itself stays English. Only `source_quote` is exempt in all cases: it must stay verbatim in the source's own language, since it's checked character-for-character against the source text.

**Register:** Spanish never addresses the reader in the second person — `tú`, `vos` and `usted` are each regionally marked, so es.wikipedia's own interface avoids all three. Which impersonal form to use depends on what the string *is*:

| String is | Register | Example |
|-----------|----------|---------|
| An action label — button, link, menu item, input placeholder | Bare infinitive | `Subir un PDF`, `Pegar aquí el texto de la fuente…` |
| A sentence of running prose | Impersonal `se`, or a framing verb | `Se puede hacer clic en…`, `Conviene leer la fuente…` |

A bare infinitive reads as a clipped fragment once it has to carry a whole sentence, which is why the two cases differ. French uses the `vous` imperative throughout, matching fr.wikipedia.

**Hebrew register:** Hebrew imperatives are gendered (`לחץ` / `לחצי`), so like es.wikipedia the table never addresses the reader: verbal nouns for action labels (`שמירה`, `העלאת PDF`), impersonal `יש ל…` / `אפשר ל…` + infinitive for prose. Its wikitext report uses plain glyphs (✓ ⚠ ✗ ?) instead of `{{tick}}`-style templates, which aren't known to exist on he.wikipedia.

**Polish register and plurals:** pl.wikipedia's terms (przypis, wstęp, treść artykułu, wersja, wikikod, prześlij). Imperatives aren't gendered in Polish, so actions use them as pl.wikipedia does; gendered forms (`-łeś/-łaś`, `jesteś pewien`) are avoided. Polish has three plural forms and the keys only two, so a plural key puts the number in a genitive phrase (`po 3 z 10 przypisów`) or a `label: number` line. Like Hebrew, its wikitext report uses plain glyphs: pl.wikipedia's `{{Tak}}`/`{{Nie}}` style a whole table cell.

**Persian register:** unlike Hebrew, Persian verbs carry no grammatical gender, so there is no form to avoid — action labels use the bare verb stem with no personal ending (`ذخیره` Save, `لغو` Cancel), the standard form across Persian software, while sentences of running prose use the polite plural imperative (`…کلیک کنید`) already standard in fa.wikipedia's own interface. `راستی‌آزمایی` ("fact-checking") is reserved for the tool's primary verify action; `بررسی` ("check/examine") covers the secondary checks (lead, uncited text, severity, knowledge).

**Right-to-left.** Two independent decisions, on purpose:

- *Text direction* follows the UI language: `createUI()` sets the sidebar's `dir` to `rtl` when `this.lang` is in `RTL_LANGS`.
- *Dock side* follows the page: `detectDockSide()` reads `<html dir>` (which MediaWiki sets from the interface language and mirrors the skin with), docking the panel left on an RTL page so it stays out of the mirrored navigation. An English sidebar on ar.wikipedia is still docked left.

Only the panel shell (`#source-verifier-sidebar`, the resize handle, `body`'s margin, `setBodyMargin()`, the resize math) knows the dock side. Everything inside the panel uses logical properties (`border-inline-start`, `margin-inline-start`, …) so it mirrors with `dir`. Source text and quotes get `unicode-bidi: plaintext`, since an English source cited on he.wikipedia must read left to right; the claim deliberately doesn't (it is in the article's language, and a Hebrew claim opening with a Latin name would flip). `tests/styles.test.js` fails if a physical `left`/`right` property appears inside the panel.

`tests/i18n.test.js` enforces this: it fails if the tables disagree on their key set, if a translation drops or renames a `{placeholder}`, if a literal `this.t()` key in `main.js` is untranslated, if a Spanish string slips into the second person, a Hebrew one into the gendered second person or a Polish one into a gendered form, or if language detection stops resolving regional variants (`es-419`) while correctly ignoring codes that merely share a prefix (`frr`, `frp`).

### Styling is token-driven — never write a theme-specific rule (read before touching CSS)

Styles live in three methods in `main.js`:

| Method | Holds |
|--------|-------|
| `styleTokens(accent)` | Every literal color, as `--sv-*` custom properties, in a `light` and a `dark` block |
| `darkOnlyStyles(root, accent)` | The few rules a token swap can't express — OOUI widget overrides and icon `filter: invert()` — emitted once per dark signal |
| `createStyles()` | All component rules, referencing colors **only** via `var(--sv-*)` |

Wikipedia exposes two independent dark signals: `html.skin-theme-clientpref-night` (explicit night theme) and `@media (prefers-color-scheme: dark) { html.skin-theme-clientpref-os }` ("follow OS" plus a dark OS). Both are fed from the *same* `tokens.dark` string, so they cannot drift apart.

**To add or restyle a component:** write one rule in `createStyles()` using `var(--sv-*)`. If you need a color that doesn't exist yet, add it to *both* the `light` and `dark` blocks of `styleTokens()`. That is the whole procedure — dark mode follows automatically, including `:hover` backgrounds, which previously had to be mirrored by hand.

Do **not** add `html.skin-theme-clientpref-*` selectors to `createStyles()`. If a rule seems to need one, it almost certainly needs a new token instead; `darkOnlyStyles()` is reserved for properties that aren't colors we control.

Provider-tinted values use the `--sv-accent` token, which tracks `getCurrentColor()`. `createStyles()` re-runs on provider change and replaces its own `<style id="source-verifier-styles">` rather than stacking a new one.

`tests/styles.test.js` enforces this: it generates the stylesheet and fails if a `var(--sv-*)` has no definition, if the two dark blocks diverge, or if `createStyles()` hardcodes a hex color. That test is the guard against the dark-mode drift this section used to describe as a recurring bug.

## Common Tasks

**Modifying the user script:** Edit `main.js` directly. Test by loading on Wikipedia via the browser console or user script page.

**Adding a new LLM provider:** Add an entry to `PROVIDERS` in `core/models.js`, implement a `callXxxAPI()` in `core/providers.js`, and add a `case` for it in `callProviderAPI()`. `tests/models.test.js` fails if the table and the dispatch switch disagree. Every front end (userscript, CLI, web UI) picks the provider up from the table with no further wiring.

**Bumping a model:** Change it in `core/models.js` only. `tests/models.test.js` fails if a model id reappears as a literal in `main.js`.

**Updating the benchmark:** Edit `dataset.json` or re-extract with `npm run extract`, then run `npm run benchmark` and `npm run analyze`. Results carry `source_quote` / `quote_status` / `quote_verified` per row; `npm run analyze` reports per-provider quote offer rate and fidelity (share of offered quotes actually found in the source).

**Comparing two benchmark runs:** `npx ccs compare <control.json> <treatment.json> --dataset <dataset.json>` (or `npm run compare -- ...` from `benchmark/`). Emits JSON / Markdown / HTML with per-provider accuracy deltas and flip counts; supports subset filters and a `--noise-floor` threshold. See `docs/comparing-benchmark-runs.md`.

**Running tests:** `npm test` from the repo root. Tests use `node:test` + `node:assert/strict` and import the modules they cover directly — a script that runs work on import (e.g. `main()` at module load) needs to gate that behind `if (process.argv[1] === fileURLToPath(import.meta.url))` so importing it for tests doesn't trigger the runner. `extract_dataset.js` and `benchmark/run_benchmark.js` follow this pattern.
