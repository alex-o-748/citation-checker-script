# Worker-side Logging Implementation Reference

## Neon DB Schema

```sql
CREATE TABLE verification_logs (
  id SERIAL PRIMARY KEY,
  ts TIMESTAMPTZ DEFAULT now(),
  check_id TEXT UNIQUE,        -- minted client-side, joins feedback to the check
  kind TEXT DEFAULT 'source',  -- 'source' | 'group'
  article_url TEXT,
  article_title TEXT,
  revision_id BIGINT,          -- the article revision the check ran against
  citation_number TEXT,        -- comma-joined for kind='group'
  source_url TEXT,             -- null for kind='group' (several sources)
  provider TEXT,
  model TEXT,
  verdict TEXT,
  confidence INT,
  reason_type TEXT,
  claim_text TEXT,             -- truncated to 2000 chars client-side
  llm_comments TEXT,           -- ditto
  source_quote TEXT,           -- ditto; '' when the model offered no quote
  quote_status TEXT            -- see QUOTE_STATUS_LIST in core/quote.js
);
```

Migration for the deployed table, which predates the last eight columns:

```sql
ALTER TABLE verification_logs
  ADD COLUMN check_id TEXT UNIQUE,
  ADD COLUMN kind TEXT DEFAULT 'source',
  ADD COLUMN model TEXT,
  ADD COLUMN revision_id BIGINT,
  ADD COLUMN claim_text TEXT,
  ADD COLUMN llm_comments TEXT,
  ADD COLUMN source_quote TEXT,
  ADD COLUMN quote_status TEXT;
```

(`reason_type` is already sent by the client; add it too if the deployed table
is older than that change.)

The client sends `revision_id`, `source_quote` and `quote_status` whether or
not the columns exist — the INSERT statement in the Worker names its columns
explicitly, so an unmigrated table simply drops them rather than erroring. Add
the columns to the INSERT once they exist.

### The quote_status vocabulary is shared with the client

`exact`, `normalized`, `partial`, `not-found`, `too-short`, `empty`,
`no-source` — defined by `QUOTE_STATUSES` / `QUOTE_STATUS_LIST` in
`core/quote.js`, and duplicated as `QUOTE_STATUS_VALUES` in the Worker
(`alex-o-748/public-ai-proxy`, `src/index.js`), which stores `NULL` for a value
it does not recognize.

The duplication is unavoidable across two repositories, so it is pinned from
the client side: `tests/quote.test.js` asserts the exact list, and asserts that
every declared status is reachable and every reachable status is declared.
A new status makes that test fail, which is the reminder to update the Worker.
Without the pin, adding one would write `NULL` to the column indefinitely and
nothing would say so.

### Why unverified quotes are logged

`quote_status` is the outcome of checking the model's quote against the source
text it was shown (`core/quote.js`). The UI shows a quote only when that check
passes; the log stores it either way.

That asymmetry is deliberate. A `not-found` row means the model produced a
passage the source does not contain — which is the most interesting row in the
table, both for judging a provider and for spotting a claim whose source was
misread. Filtering those out at the client would leave a log that can only tell
you about the cases that already went well:

```sql
-- quote fidelity per provider
SELECT provider,
       count(*) FILTER (WHERE source_quote <> '')                    AS offered,
       count(*) FILTER (WHERE quote_status IN ('exact','normalized')) AS verified
FROM verification_logs
WHERE verdict IN ('SUPPORTED', 'PARTIALLY SUPPORTED')
GROUP BY provider;
```

### Why the revision id is recorded

Without it a logged verdict describes a page that has since moved on. A
disagreement about a verdict can't be separated from an edit to the claim, and
two prompt or model versions can't be compared, because they were never shown
the same text — the fixed page is the whole point. `normalizeRevisionId()` in
`core/feedback.js` is the gate: a positive integer or null, never `wgRevisionId`'s
0 (a preview or special page, which is not a revision).

The client sends `wgRevisionId` — the revision actually on screen, and so the
one that was read — falling back to `wgCurRevisionId`. The two differ only when
an old revision is being viewed, which is exactly the case where naming the
current one would be wrong.

### Why `check_id` is minted in the browser

The client generates the id (`newCheckId()` in `core/feedback.js`) instead of
reading back a `SERIAL`. Logging stays fire-and-forget — the feedback controls
attached to a result are usable immediately, with no round trip to await — and
the id still exists if the log write failed. The cost is that the id is
client-supplied and therefore untrusted; for research telemetry that is an
acceptable trade, but don't build anything security-sensitive on it.

### Why claim text and rationale are stored

A rating against a row that holds only a verdict is uninterpretable: you learn
that check `a7f3k2q9` was wrong without learning what it claimed or why the
model decided that. Both fields are public content already (article prose and
LLM output), and both are capped at `MAX_LOGGED_TEXT` before they leave the
browser.

## Cloudflare Worker Changes

Install the Neon serverless driver:

```
npm install @neondatabase/serverless
```

Add `DATABASE_URL` as a secret in the Worker settings (Cloudflare dashboard > Workers > Settings > Variables > Secrets).

The value should be your Neon connection string, e.g.:
`postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require`

### Handler code

Add this to the Worker's `fetch` handler, before the existing route logic:

```javascript
import { neon } from '@neondatabase/serverless';

// Inside fetch handler:
if (request.method === 'POST' && url.pathname === '/log') {
  // Return 200 immediately, log in background
  const body = await request.json();
  const sql = neon(env.DATABASE_URL);

  ctx.waitUntil(
    sql`INSERT INTO verification_logs
        (check_id, kind, article_url, article_title, revision_id, citation_number,
         source_url, provider, model, verdict, confidence, reason_type,
         claim_text, llm_comments, source_quote, quote_status)
        VALUES (${body.check_id}, ${body.kind}, ${body.article_url}, ${body.article_title},
                ${body.revision_id}, ${body.citation_number}, ${body.source_url},
                ${body.provider}, ${body.model}, ${body.verdict}, ${body.confidence},
                ${body.reason_type}, ${body.claim_text}, ${body.llm_comments},
                ${body.source_quote}, ${body.quote_status})`
      .catch(err => console.error('Log write failed:', err))
  );

  return new Response('ok', {
    headers: { 'Access-Control-Allow-Origin': '*' }
  });
}

// Also handle CORS preflight for /log:
if (request.method === 'OPTIONS' && url.pathname === '/log') {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
```

### Key points

**This column list is the thing that goes stale.** The client adds fields to the
payload freely — `buildLogPayload()` in `core/feedback.js` is the source of
truth for what is sent — but a field only lands in the table if it is named
here *and* the column exists. Neither omission produces an error: the INSERT
succeeds writing the columns it does name, and the rest are dropped in silence.
When a new field appears to be "not populated," check this list before
suspecting the client.

- `ctx.waitUntil()` lets the response return immediately while the DB write happens in the background
- `neon()` from `@neondatabase/serverless` uses HTTP queries (no TCP), which works in Cloudflare Workers
- CORS headers are needed since the script runs on `en.wikipedia.org` and posts to the Worker domain
- The `.catch()` ensures a failed DB write never surfaces as an error to the client

## Feedback endpoint

Ratings and talk-page pointers arrive on a second endpoint. Same shape as
`/log`, with one difference: it **awaits the insert and reports failure**.
`/log` is invisible telemetry and should never surface an error; `/feedback` is
the response to a button the user deliberately pressed, so a silent no-op would
be worse than an error message.

```sql
CREATE TABLE feedback (
  id SERIAL PRIMARY KEY,
  ts TIMESTAMPTZ DEFAULT now(),
  -- Deliberately NOT a foreign key: /log and /feedback are two independent
  -- fire-and-forget POSTs from the browser, so a dropped or slow log write
  -- would make the FK reject a rating the user legitimately gave. An orphan
  -- feedback row is recoverable; a rating the user was told failed is not.
  check_id TEXT,
  rating SMALLINT,           -- +1 / -1, null for correction-only rows
  corrected_verdict TEXT,    -- from the thumbs-down chips
  wiki_section TEXT,         -- talk-page section, filled in by the scrape (see below)
  client_id TEXT             -- random per-browser token, dedupe only
);

CREATE INDEX feedback_check_id_idx ON feedback (check_id);
```

A single check can produce several rows: a thumbs-down, then a corrected
verdict. Only the first carries `rating`, so
`count(*) FILTER (WHERE rating IS NOT NULL)` is the rating count and doesn't
double-count a rating the editor then elaborated on.

```javascript
if (request.method === 'POST' && url.pathname === '/feedback') {
  const body = await request.json();
  const sql = neon(env.DATABASE_URL);

  try {
    await sql`INSERT INTO feedback
        (check_id, rating, corrected_verdict, wiki_section, client_id)
        VALUES (${body.check_id}, ${body.rating}, ${body.corrected_verdict},
                ${body.wiki_section}, ${body.client_id})`;
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  } catch (err) {
    console.error('Feedback write failed:', err);
    return new Response('error', {
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
}
```

`OPTIONS /feedback` needs the same preflight response as `OPTIONS /log`.

### What is deliberately not stored

No username, on any row. The sidebar tells users that results are logged
without recording who ran them, and a rating is covered by that promise. A
talk-page comment *is* signed — but that signature lives on the wiki, where the
editor chose to put it, not in this table. `wiki_section` points at the
discussion; resolving it to a person means going to the wiki and looking.

`client_id` is a random token minted once per browser in `localStorage`. It
exists so repeat clicks can be collapsed and distinct-ish users counted; it is
not derived from anything about the user and does not survive clearing site
data.

## Feedback routing

Where a piece of feedback goes is decided by what kind of thing it is, not by
where the user clicked:

| Feedback | Destination | Why |
|----------|-------------|-----|
| 👍 / 👎, corrected verdict | Neon, via `POST /feedback` | High volume, only useful aggregated, must join to the check. An edit per rating would be absurd friction and unaggregatable. |
| Written comment | New section on `User talk:Alaexis/AI_Source_Verification` | Needs to be public and to support follow-up questions. A database is a terrible forum. |

`check_id` is on both sides, so the two can be joined: the heading and a
trailing HTML comment on each talk section carry the id, and the scheduled
talk-page scrape matches on it.

### The comment path uses Wikipedia's own edit form

The script does not write the comment. Clicking **Comment** opens
`action=edit&section=new` on the talk page in a new tab, with the context
already in the edit box, and the editor writes and publishes there.

That means preview, the signature button, and — the reason
this beats an API post — native handling of blocks, protection, CAPTCHAs and
abuse filters. An API post turns every one of those into a generic failure the
script has to explain badly. It also means nothing is ever written under
someone's account without them seeing the exact text first, because the text is
sitting in their edit box.

A URL can set the target page and the heading (`preloadtitle`) but has no
parameter for body text. That is what `preload` is for: it starts the edit box
off with the contents of another page, substituting `$1`, `$2`… from
`preloadparams[]`. So:

**`User:Alaexis/AI_Source_Verification/feedback-preload`** contains exactly:

```
$1<noinclude>
Preload target for [[User:Alaexis/AI_Source_Verification|Source Verifier]]'s
feedback button. The single $1 above is substituted with the feedback text at
edit time — please don't add anything else to this page or edit summaries
break. Deleting this page breaks the script's Comment button.
</noinclude>
```

The whole body travels as one parameter, so `buildTalkSectionBody()` in
`core/feedback.js` stays the only place the section layout is defined and this
page never needs to change again.

The trade for all of this: because the editor publishes it themselves, the
script never learns whether they went through with it. So `wiki_section` is not
written at click time — the daily scrape resolves the link instead, matching
the `<!-- source-verifier check: … -->` marker in each section.

### The section is split by who wrote what

Everything the tool produced — article, revision, source, verdict, claim,
rationale — goes inside a `{{hidden begin|title=Check details}}` … `{{hidden end}}` box.
The **Article** line carries the revision as a permalink
(`…, citation [12], revision [<permalink> 1234567]`) for the same reason the log
column exists: the plain article link points at whatever the page says today, so
without it a reader arriving at the section a month later can't tell whether
they are looking at the text the tool read.
Everything the editor supplies stays visible above the signature: the
corrected verdict, and their prose under an **`Editor's explanation:`** label.
A reader scanning the talk page sees the human argument, not five bullets of
machine output; the context is one click away when they want to check it.

Two things follow from that split and are load-bearing:

- **The begin/end template pair, not `{{collapse|…}}`.** The latter makes the
  bullets a template *parameter*, where a stray `|` or `=` in a source URL
  silently truncates the box. As body text between two templates they are
  inert. `{{cot}}`/`{{cob}}` is wrong for a different reason — it renders "the
  following discussion is closed", and this was never a discussion.
- **The signature is preloaded, and only into the classic form.** See below.

`CHECK_DETAILS_TITLE` and `EDITOR_EXPLANATION_LABEL` are exported from
`core/feedback.js` because they are the seam between this layout and anything
reading it back: the scrape tells machine context from human text by those two
strings.

### The signature is preloaded, and the classic form is forced

The explanation line ends with `~~~~`, and `buildCommentUrl()` adds
`dtenable=0`. The two go together.

Four tildes are not text. They are an instruction to MediaWiki's **pre-save
transform**. The classic wikitext form runs it over the new section when the
editor publishes, so the tildes become *their* signature. DiscussionTools' new
topic tool signs for the editor itself and can leave preloaded tildes in the
page intact. Literal tildes in saved wikitext are a landmine: the next account
to save the page, for any unrelated reason, gets *its* name and *its* edit
timestamp stamped in. That is what happened on check `4d9d0118`: the section
was signed `DeadbeefBot II … 21:01, 4 August 2026 (UTC)`, by a bot that had
merely edited the page.

The first fix (August 2026) removed the signature from the preload, on the
belief that the new topic tool was what opened and would sign. It wasn't:
every section opened from the Comment button from then until December 2026
was saved by the classic editor (edit tag `wikieditor`, never
`discussiontools-newtopic`), which signs nothing for you, and most of those
sections went unsigned. `dtenable=0` makes the classic form certain rather
than observed, and with it the preloaded signature is always expanded by the
save that publishes it.

The guidance comment says "signature" in words. Tildes inside an HTML comment
are expanded too, so a second set there would sign the section twice,
invisibly. `tests/feedback.test.js` fails if the body has other than one
signature, if it sits in a comment, or if the URL drops `dtenable=0`.

**Consequence for the scrape.** `section_is_new()` dates a section by its
`(UTC)` timestamp. Sections opened from August to December 2026 often have
none, so a section carrying the check-id marker with *no* timestamp is let
through rather than dropped. That fallback stays for those old sections and
for an editor who deletes the signature.
