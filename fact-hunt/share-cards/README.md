# Share cards: fixes already made

Cards for sharing fixes that have already been made on Wikipedia, drawn in Fact Hunt's own look: the "Wikipedia said" and
"Its source says" panels, the red wavy flag, the yellow evidence highlight and the app's wording (tokens from
[`../public/app.css`](../public/app.css)). Each fix is a **puzzle**, where the reader looks for the place the sentence
disagrees with its source, and an **answer**. Every puzzle says the sentence is already fixed, so nobody goes off to "fix"
a correct one.

All eighteen are fixes Alaexis made on English Wikipedia. The first eight were made on 4 Dec 2026, each a different kind
of error; ten more were added on 6 Dec.

![All eighteen cards, each puzzle beside its answer](00-contact-sheet.png)

## Files

| File | What it is |
|---|---|
| `cards.json` | The cards' text: what Wikipedia said and the words flagged in it, what it says now, the source quote and the evidence highlighted in it |
| `render.cjs` | Draws the cards with Chromium: `node render.cjs cards.json out/`. Add slugs to draw only those, e.g. `swift-kelce` |
| `source-serif-4-latin-*.woff2`, `SourceSerif4-LICENSE` | The serif face, embedded in each card (SIL Open Font License) |
| `00-contact-sheet.png` | All eighteen at a glance, each labelled with its kind of error |

The renderer needs Playwright (`npm i playwright` where it isn't installed already). **Inter**, the sans face, is read
from the system fonts; where it isn't installed, the labels fall back to DejaVu Sans, so install or embed it first.

For each card it makes:

- a puzzle and an answer at 1200×675 and at 1080×1350, as PNGs at 2× (2400×1350 and 2160×2700), so text stays sharp;
- a two-page PDF: the portrait puzzle, then its answer.

It also makes the contact sheet. Only the contact sheet is committed; the renderer remakes the rest.

## The first eight

| # | Article | Kind of error | Wikipedia said → its source says | Readers/month |
|---|---|---|---|---|
| 1 | Wedding of Taylor Swift and Travis Kelce | A rumour, stated as fact | "already a couple" → "the potential power couple, albeit with unconfirmed reports" (ESPN, 24 Sep 2023) | ~19,000 |
| 2 | Haakon VIII | A 1996 source for a 1999 degree | "received a Bachelor of Arts degree … in 1999" → "enters Berkeley as a junior" (San Francisco Chronicle, 27 Aug 1996) | ~43,000 |
| 3 | Mass media | One statistic, read as two | "the number of podcasts listeners doubled, while podcasts grew by 122%" → "'Share of Ear' has more than doubled … it's grown by 122%" (WARC, 4 Jun 2019) | ~53,000 |
| 4 | 2026 Bolivian protests | Cause and effect reversed | "Fuel shortages are also rampant… after a presidential decree in December 2025" → Paz took office "inheriting… chronic fuel shortages" (MercoPress, 18 Dec 2025) | ~1,500 |
| 5 | J. Craig Venter | Embellished | "severely injured and dying marines on a daily basis" → "tended to thousands of soldiers wounded during the Tet offensive" (BBC, 21 May 2010) | ~2,700 |
| 6 | Minecraft | Wrong date | "early 2011" → "Dec. 20, 2010" (IGN, 12 Jan 2011) | ~170,000 |
| 7 | Carlos Vila Nova | Lost in translation | "Grand Collar" → "Grande Cruz" (Notícias ao Minuto, 31 Jul 2024) | ~2,100 |
| 8 | Mass media | The wrong people surveyed | "40% of participants rely on social media for news…" → "about 40 percent of U.S. journalists said that social media are very important to their work" (Indiana University survey, 2014) | ~53,000 |

- **1, Swift/Kelce.** Both cited sources say rumour: the card quotes ESPN, and Business Insider (21 Sep 2023) opens "Rumors
  have been swirling that Taylor Swift is casually dating…".
- **2, Haakon VIII.** The source doesn't contradict the degree; it predates it. So this card's puzzle reads "This Wikipedia
  sentence cited a newspaper from 1996. Can you spot the problem?" instead of the usual wording.
- **3 and 8** both come from Mass media. In 3, the doubling and the 122% are one figure, and it measures share of
  listening, not listeners. In 8, the sentence sat in a paragraph on citizen journalism, so it read as being about the
  public.
- **4, Bolivia.** The source cited for the decree is the one that says the shortages came first: the decree is from
  December, and Paz had already taken office in November "inheriting… chronic fuel shortages".
- **7, Vila Nova.** An honours-list entry, not a sentence, so its puzzle says "This line on Wikipedia disagreed with its
  Portuguese source." The card joins the list's two levels: "Equatorial Guinea:" and the entry under it.

## The next ten

| # | Article | Kind of error | Wikipedia said → its source says | Readers/month |
|---|---|---|---|---|
| 9 | Club América | A shoot-out, scored as goals | "defeated Monterrey 6–5… Alfonso Portugal scored five of América's six" → "igualado a un gol… una serie de penales" (Club América, 6 Nov 2015) | ~25,000 |
| 10 | Mass media | England, counted as Britain | "the population of 1950s Britain… forty-one to forty-three million" → "England Country: Total Population… 1951: 41,164,356" (A Vision of Britain through Time) | ~53,000 |
| 11 | Asia | Three centuries too late | "the highest GDP per capita until 1500" → "per capita income also led Western Europe until about the 12th century" (World Bank, *China and the Knowledge Economy*, 2001) | ~96,000 |
| 12 | Mall of America | Wrong opening date | "on February 3, 1994" → "opened its doors in October 1994" (The Hustle) | ~17,000 |
| 13 | The Unselected Journals of Emma M. Lion | Off by one | "four or five books" → "five to six volumes" (Deseret News, 17 Sep 2026) | ~18,000 |
| 14 | Garbage | Wrong year | "In 2017, China's waste import ban…" → "From 1 January 2018, China banned 24 categories of solid waste" (INTHEBLACK, 2018) | ~76,000 |
| 15 | Glen Hansard | Wrong month | "in December 2018" → "held in her honor in Los Angeles last November" (Rolling Stone, 5 Feb 2019) | ~44,000 |
| 16 | Mass media | All subscriptions, read as digital ones | "digital subscriptions now accounting for a third" → "Subscriptions… accounting for over a third of total circulation" (Audit Bureau of Circulations, 2026) | ~53,000 |
| 17 | Los Angeles International Airport | A year early, and a move that didn't happen | "expanded and relocated… in 2018" → "has operated on the ground floor since 2017" (Los Angeles Times, 12 Jun 2019) | ~37,000 |
| 18 | 2026 Kazakh legislative election | A plan, stated as done | "was formed in April 2026" → "announcing its intention to establish a new political party" (Qazinform, 15 Apr 2026) | ~3,100 |

- **9, Club América.** The source is Spanish, so the puzzle says so, as Vila Nova's does. The match ended 1–1, and in 1964
  one player took all of a side's penalties: Portugal took six and scored five.
- **10 and 16** are from Mass media too, as are 3 and 8. In 10, the population source cited was England's table, not
  Britain's.
- **11, Asia.** Removed after being in the article for about two years, as Alaexis reports. The report's table 1.1 gives
  China 600 and Europe 774 per head in 1500. The article has been reworded since; "Now it says" is the current
  sentence, which no longer makes the claim. **The quote comes from a scan read by text recognition**, whose columns
  interleave with a margin note, and the sentence seems to continue "and the world until the 18th century". Read p. 2
  in the PDF before posting this one: if that continuation is real, the cut needs rethinking.
- **17, LAX.** "First floor" isn't the error (in American usage it is the ground floor); the year and the move are.

## How each card was checked

- **Only fixes still in place.** A fix that was reverted, contested or rewritten since is left out.
- **"Wikipedia said"** is the wikitext of the revision before the fix, with links shown as plain text. None of the quoted
  spans contains a template.
- **"Now it says"** is the revision current on 4 Dec 2026 (cards 1–8) or 6 Dec 2026 (9–18). Haakon's sentence has been copy-edited since the fix: "the
  Oxford University" became "Oxford University".
- **Source quotes** are verbatim from each source's text, fetched on 4 Dec 2026 (cards 1–8) and 6 Dec 2026 (9–18) through a text-extraction service.
  - ESPN, WARC and the Indiana University PDF were read from Wayback Machine copies. WARC's live page is now paywalled.
  - The BBC article was read at its old `news.bbc.co.uk` address, which has the same story ID, 10138849.
  - The Club América page, the Los Angeles Times article and the Vision of Britain table were read from Wayback copies.
- **Changes to the quotes are typographic only.** PDF line-break hyphens are rejoined ("jour-nalists" → "journalists"),
  apostrophes are curled, and "…" marks a cut.
- **Dates on source labels** come from the pages themselves, except INTHEBLACK's and the ABC report's years, which
  come from the Wikipedia citations. The Hustle's page showed no date, so its label has none.
- **Readers** are page views in the past 30 days, from each article's info page on 3–4 Dec 2026 (1–8) or 6 Dec 2026 (9–18), rounded to two figures.

## Adding a card

A card is one entry in `cards.json`:

- `said`, `now` and `quote` are the three texts.
- `flag` (in `said`), `nowBold` (in `now`) and `evidence` (in `quote`) are the marked words. Each is a string or a list,
  and each must appear verbatim in its text. The renderer stops if one is missing or two overlap.
- `saidItalic`, `nowItalic` and `quoteItalic` list the words to set in italics, such as titles.
- `kicker` and `ask` replace the puzzle's two lines when the usual wording doesn't fit.
- `type` is the kind of error, `source` is the label above the quote, `readers` is monthly page views, and `revid` is the
  fix itself (`index.php?diff=<revid>` shows it).

## For video versions

- **The answer card is the puzzle plus three marks:** the red flag under Wikipedia's words, the yellow highlight on the
  source's evidence, and "Now it says". Revealing them in that order tells the story.
- **The words don't change.** Layout, timing and size can; the text in `cards.json` was checked word for word, so it can't.
