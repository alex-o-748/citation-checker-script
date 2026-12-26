# Fact Hunt

Find and fix inaccuracies on Wikipedia: places where an article disagrees with its own cited source. Design: [`docs/design-plans/2026-11-23-fact-hunt-app.md`](../docs/design-plans/2026-11-23-fact-hunt-app.md).

Two parts:

| Part | Where | Does |
|---|---|---|
| **Card builder** | `service/run-build-cards.js`, `service/cards/` | Daily. Turns stored findings into cards. It runs the "could both be true?" model call, re-reads each article (protection, pending changes, is the sentence still there), and adds topics and monthly readers. Writes `cards.json` |
| **The app** | this folder | Serves the cards: a Node server with no runtime dependencies, one static page, share pages with link previews. Records answers and fixes in an append-only event log. Calls no model |

## Run it locally

```bash
cd fact-hunt
npm install          # optional: only for the PNG link previews (@resvg/resvg-js)
npm run dev          # http://localhost:8000, on dev/sample-cards.json
```

`npm run dev` sets `WIKI_CHECKS=off`, so "Did it work?" always says yes, fixed or tagged as the player chose, and nothing calls Wikipedia. `dev/sample-cards.json` is two benchmark rows written by hand. It isn't the builder's output; don't deploy it.

## After a catch: which one is wrong?

The app doesn't know which of the two texts is wrong, so the caught screen asks. The first two answers have equal weight.

| The player says | What happens | The card becomes |
|---|---|---|
| **Wikipedia is wrong** | "Fix it": three steps, then Wikipedia's visual editor at the right section | `fixed`, once the flagged words are gone |
| **The source is wrong or outdated** | "Tag it": three steps to paste `{{Better source needed}}` after the footnote, in the same editor. The sentence stays | `tagged`, once a new tag is there |
| **Not sure** | A note on the article's talk page | `asked`, when they say they posted it |

- **The tag is named in one place**, `SOURCE_TAG` in `lib/wiki.js`: its name, what readers see, and its other names on Wikipedia, which the check has to recognize. Its reason and the edit summary have to hold for any card, so they say the source *may* be wrong or out of date.
- **A tag leaves the sentence as it was**, so `checkTag()` looks for a new tag between the sentence and the end of its paragraph. It compares with the article as it stood when this player first chose "Tag it", because an older tag may already be there. If it can tell what went wrong it says so: the tag is inside a footnote, its code was saved as plain text, or the sentence had one before.
- **Swapping the source counts too.** The tag screen says that beats tagging, so a card whose source's address has gone from the article also becomes `tagged` (`how: "source"` in the event). A source cited elsewhere in the same article isn't noticed.
- **If the flagged words are gone**, the card is `fixed` whichever path the player was on.
- **Tags aren't fixes.** They have their own count, aren't followed for reverts, and never move the stop rule. When the stop rule pauses fixing, "Wikipedia is wrong" leads to the talk page and tagging stays on.
- **The editor link is `veaction=edit`**, the visual editor. It turns a pasted `{{…}}` into the template (tried by hand on 2026-12-24). From reading its code, not tried: on a desktop it takes the edit summary from the link, and the phone version doesn't seem to, so the summary always has a Copy button.

## Build cards

```bash
# From batch CSVs (anywhere):
node service/run-build-cards.js --findings-csv batch1.csv --findings-csv batch2.csv --out cards.json
# From ToolsDB (on Toolforge):
node service/run-build-cards.js --from-toolsdb --wiki enwiki --out cards.json
```

The builder reuses its previous output: model decisions are cached per card and prompt version, topics per page, and readers per month. Each run re-reads every candidate article, which is the freshness check. It replaces the file with a rename, and the app notices the new file on its next request. The end of a run prints why each finding was dropped.

### Only confirmed cards

`--confirmed service/cards/confirmed-enwiki.json` deals only the cards on that list. The live app's build uses it. **Without the flag, every rejected card comes back.** A missing or malformed list stops the build and leaves the current cards file as it is. Cards that aren't on the list are counted as `not_confirmed`.

The list began as 445 of the 1,290 cards live on 2026-11-28: those GLM-5.3 called NOT SUPPORTED with the reason `contradiction`, when `service/run-recheck.js` had it re-read each claim against a fresh copy of its source. NOT SUPPORTED alone isn't enough, because it includes omissions, where the source just doesn't mention the claim. How many of the 445 are right hasn't been measured.

**New cards come from the daily sweep.** The `enwiki-sweep` job (`service/jobs.yaml`) checks 5 new articles a day, has GLM-5.3 re-read what it flags, and adds the cards that pass the same rule to a second list on Toolforge, `~/fact-hunt/confirmed-added-enwiki.json` (`service/run-confirm-cards.js`). The build reads it with `--confirmed-added`. A missing second list is fine; a damaged one stops the build. To take a wrong card off it, delete its id from `ids` and leave its entry under `added`, so it isn't put back. Each run's `cards-added.csv` shows what it added.

Every listed card still has to pass the builder's other checks, so the app can show fewer than are listed. A card found to be wrong is taken off by deleting its id (the first: `512cfc3084c5`, 2026-12-22, a planned launch date).

## Invite-only, and the shared deck

The app can be shared two ways. People you trust get an **invite link**, which opens the whole app. Anyone else sees only the **shared deck**: cards you have read yourself and added to it. Without either key set, the app is open to everyone, as before.

| Who | How they get in | Sees |
|---|---|---|
| You | `https://fact-hunt.toolforge.org/?key=<OWNER_KEY>` | Everything, plus "Add to the shared deck" under every card and a **Shared deck** page (`/deck`) |
| Invited players | `https://fact-hunt.toolforge.org/?key=<one of INVITE_KEYS>` | Everything |
| Anyone else | Any link | The shared deck. The home page has one Start button and no topics; a link to a card outside the deck says it isn't open to everyone yet |

**Adding cards to the shared deck.** Play a card. Under it, "Add to the shared deck" puts it in, and "Copy link" then copies its address. The **Shared deck** page lists every card in the deck with its status (a card leaves play when it is fixed, its source is tagged, it is sent to the editors, or dropped from the cards file), and takes a pasted card link or id. Adding and removing are events in the event log (`t: 'vet'`), so the deck survives restarts and redeploys.

- **A key goes in the address once.** The server keeps it in a cookie (400 days, `HttpOnly`) and redirects to the same page without it, so it isn't copied into a link someone shares. `?key=` with nothing after it forgets the cookie, so you can see the app as a visitor does.
- **The server enforces it, not the page.** A visitor's requests for a card outside the deck get a 403 from every API route, its preview image is a 404, and its `/c/` page carries the home page's preview text.
- **Removing a key from `INVITE_KEYS` locks its holders out** on their next request. Give each person or group their own key to make that possible.
- **Fix pages (`/f/`) stay public**, since the fix is already on Wikipedia.
- **Visitors can fix a shared card**, under the same stop rule as everyone else.
- **Link previews follow the same rule.** Link-preview crawlers have no cookie, so a card outside the deck gets no rich preview, even when an invited player shares it. The caught screen says so under such a card.

## Configuration

| Variable | |
|---|---|
| `PORT` | Port (Toolforge sets it) |
| `CARDS_FILE` | The builder's output |
| `EVENTS_FILE` | The event log (JSON lines). Without it, events are kept in memory only |
| `BASE_URL` | Public origin, e.g. `https://fact-hunt.toolforge.org`. Link previews need absolute URLs |
| `PROJECT_PAGE` | On-wiki page linked from every edit summary, e.g. `User:Alaexis/Fact Hunt` |
| `FIX_OVERRIDE` | `on` or `off`: the owner's switch over the stop rule (more than 10 reverted in a block of 50 fixes turns Fix off). Tagging and asking stay on |
| `WIKI_CHECKS` | `off` for local development only |
| `FONT_DIR` | A folder of `.ttf`/`.otf` files for the preview images, e.g. Inter and Source Serif 4 |
| `OWNER_KEY` | Your key: the whole app, plus choosing the shared deck. Setting it (or `INVITE_KEYS`) makes the app invite-only |
| `INVITE_KEYS` | Comma-separated keys for invited players. Each opens the whole app |

## API

| Route | |
|---|---|
| `GET /api/topics` | Topics with open counts, fixes so far, the latest fix, whether Fix is on |
| `GET /api/next?topic=` | The next card for this session. A new session's first card is a fixed one, as a warm-up; `warmup=no` skips it |
| `GET /api/card/:id` | One card (puzzle links), or its before and after if it's fixed |
| `POST /api/answer` | `{card, kind: tap, token}`, `{kind: confirm, value}`, `{kind: same}` or `{kind: skip}`. Returns the flagged words, and the fix, tag and ask links and texts, only after an answer |
| `POST /api/hold` | `{card, action: fix\|tag\|ask}`: holds the card for 20 minutes |
| `POST /api/check` | Has the sentence changed? If so, the card is fixed. For someone who chose "Tag it": is there a new tag, or a different source? If so, `{tagged: true, how}`; if not, `problem` says why when it can tell |
| `POST /api/asked`, `POST /api/shared` | Record a talk-page note, a share |
| `POST /api/vet` | `{card, on: true\|false}`: adds a card to the shared deck or takes it out. Owner only |
| `GET /api/vetted` | The shared deck, newest first, with each card's status. Owner only |
| `POST /api/opened` | `{card, target: article\|source\|editor\|tag-editor}`: a reader followed the link to the article or the source, or clicked "Open Wikipedia’s editor" on the fix screen (`editor`) or the tag screen (`tag-editor`). Recorded with whether they had answered the card yet |
| `/c/:id`, `/f/:id`, `/t/:topic` | Puzzle, fix and topic pages, with Open Graph tags |
| `/deck` | The owner's view of the shared deck |
| `?key=` on any page | Stores an access key in a cookie and redirects without it |
| `/og/c/:id.png`, `/og/f/:id.png` | Link preview images |

Every API call carries `X-Session`, a random id the page makes and keeps in `localStorage`. That id is all that's stored about anyone.

## Deploying on Toolforge

Two tools take part. The **batch tool** you already run builds the cards, because it holds `citation_findings`, the repo and its dependencies. A new **`fact-hunt` tool** serves the app. The cards file passes between them through the batch tool's home directory.

The code is on branch `ccr-9be554df-3rlar1` until it is merged; check out `main` below once it is.

**1. In the batch tool: build cards daily.**

```bash
become <batch-tool>
cd ~/citation-checker-script && git pull     # the checkout the sweeps run from
mkdir -p ~/fact-hunt && chmod o+rx ~ ~/fact-hunt
toolforge jobs run build-cards-once --image node20 --wait \
  --command "cd ~/citation-checker-script && node service/run-build-cards.js --from-toolsdb --wiki enwiki --confirmed service/cards/confirmed-enwiki.json --confirmed-added ~/fact-hunt/confirmed-added-enwiki.json --out ~/fact-hunt/cards.json"
cat ~/build-cards-once.err                   # the counts, and why each finding was dropped
chmod o+r ~/fact-hunt/cards.json
toolforge jobs run build-cards --image node20 --schedule "23 4 * * *" \
  --command "cd ~/citation-checker-script && node service/run-build-cards.js --from-toolsdb --wiki enwiki --confirmed service/cards/confirmed-enwiki.json --confirmed-added ~/fact-hunt/confirmed-added-enwiki.json --out ~/fact-hunt/cards.json && chmod o+r ~/fact-hunt/cards.json"
```

**2. Create the `fact-hunt` tool** at toolsadmin.wikimedia.org (it takes a few minutes to appear), then:

```bash
become fact-hunt
git clone https://github.com/alex-o-748/citation-checker-script.git ~/src
ln -s ~/src/fact-hunt ~/www/js            # the Node webservice runs `npm start` here
head -c 300 /data/project/<batch-tool>/fact-hunt/cards.json   # this tool can read the cards
toolforge envvars create CARDS_FILE /data/project/<batch-tool>/fact-hunt/cards.json
toolforge envvars create EVENTS_FILE /data/project/fact-hunt/events.jsonl
toolforge envvars create BASE_URL https://fact-hunt.toolforge.org
toolforge envvars create PROJECT_PAGE User:Alaexis/Fact Hunt
toolforge envvars create OWNER_KEY "$(openssl rand -hex 16)"          # invite-only from here on
toolforge envvars create INVITE_KEYS "$(openssl rand -hex 12)"        # one per person or group, comma-separated
toolforge envvars show OWNER_KEY                                      # `list` hides values; `show` prints one
toolforge envvars show INVITE_KEYS                                    # your links are BASE_URL/?key=<key>
toolforge webservice node20 shell            # then, inside: cd ~/www/js && npm install && exit
toolforge webservice node20 start
```

`npm install` runs inside the webservice shell so the preview renderer (`@resvg/resvg-js`) gets the binary for the image it will run on. For serif and sans text in the previews, put `.ttf` files (Source Serif 4 and Inter, both OFL) in `~/fonts` and add `FONT_DIR=/data/project/fact-hunt/fonts`.

**3. Check it**: open https://fact-hunt.toolforge.org, then `toolforge webservice logs`. A new value of an envvar reaches the app only after `toolforge webservice restart`.

## What people did

`tally.js` counts the event log: sessions that answered, caught, started a fix, opened Wikipedia’s editor, finished a fix, the same three for a tag, asked the editors, shared, and followed the link to the article or the source (split by before and after answering), plus the cards whose links were followed most. Read-only.

```bash
become fact-hunt
cd ~/www/js && node tally.js --since 7d          # reads EVENTS_FILE, titles from CARDS_FILE
node tally.js /data/project/fact-hunt/events.jsonl --since 2026-12-01 --until 2026-12-08 --json
```

A session is one browser's random id, not a person. Card views aren't recorded, so a card shown and left unanswered doesn't appear.

**4. Before telling anyone**: play 30 cards yourself, create `PROJECT_PAGE` on the wiki, and post the heads-up (the design doc's guardrails).

**Updating**: `git pull` in `~/src` as the `fact-hunt` tool, then `toolforge webservice restart`. The cards file needs no restart: the app reloads it when it changes.

If the `head` in step 2 is refused, the cards file isn't readable across tools: check the `chmod`s in step 1.
