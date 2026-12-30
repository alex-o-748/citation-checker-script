# Source Verifier versions

The script updates itself: every change reaches everyone who installed it with
`importScript('User:Alaexis/AI_Source_Verification.js')`. Most changes add a
feature or fix something. A few change the verdict a citation gets, and those
are the ones that make the tool feel different from one day to the next. The
version number tells them apart:

- **The first number changes when verdicts can change**: the instructions the
  model is given (the prompt), or the default model. The same citation may get
  a different verdict in 2.0 than in 1.x.
- **The second number changes for everything else**: new features, fixes,
  wording, and changes to the extra checks (lead, severity, uncited text),
  which add findings next to the verdict without changing it.

Your version is shown at the bottom of the sidebar's Settings.

## Keeping a version you got used to

Replace the `importScript` line in your
[common.js](https://en.wikipedia.org/wiki/Special:MyPage/common.js) with the
pin line of the version you want, from the list below:

```js
mw.loader.load('//en.wikipedia.org/w/index.php?title=User:Alaexis/AI_Source_Verification.js&oldid=REVISION&action=raw&ctype=text/javascript');
```

`REVISION` is a fixed revision of the script page, so a pinned copy never
changes. To go back to updates, restore the `importScript` line.

Two things to know before pinning:

- **A pinned copy gets no fixes**, including fixes for sites or wiki layouts
  that change after it.
- **It pins the script, not the services behind it.** The free providers'
  models (Lift Wing, PublicAI, HuggingFace) and the proxy that fetches sources
  run elsewhere and can change without a new version here. When one does, it
  is listed below.

A version without a pin line has not been recorded yet. Any older state of the
script can still be pinned from the page's
[history](https://en.wikipedia.org/w/index.php?title=User:Alaexis/AI_Source_Verification.js&action=history):
the number in a revision's "permanent link" is its `REVISION`.

## Versions

### 4.2 (2026-12-30)

Verdicts: unchanged from 4.1.
Pin: not recorded yet.

This version has security fixes. If you pinned an earlier one, consider
moving to this one.

- **A claim is no longer checked against the previous citation's source.**
  This could happen when you clicked a citation whose source has to be pasted
  in, right after one whose source had loaded. A slow download or PDF could
  also replace the source of a citation you had clicked since.
- **Text from pasted sources and PDFs is always shown as plain text.** HTML in
  it used to become part of the page. PDFs are also read with a safer setting
  that closes a known hole in the PDF reader.
- **Severity ranking takes a cut-off source into account** when you paste a
  very long text or upload a very long PDF, as it already did for downloaded
  sources.
- **The sidebar is available in Persian and Italian.**

Thanks to ctbeiser for the fixes, Huji for the Persian translation and
YogSothoth-itwiki for the Italian one.

### 4.1 (2026-12-26)

Verdicts: unchanged from 4.0.
Pin: not recorded yet.

The wikitext report is easier to work from. Each row now shows the claim that
was checked, and the citation number links to the place in the text where the
source is cited. It used to link to the footnote, which doesn't say which claim
is meant when a source is cited several times. Reports saved before this
version keep their old text.

### 4.0 (2026-12-15)

Verdicts: prompt v4, Lift Wing Qwen3.8-27B by default.
Other checks: lead l1, severity s1, uncited text u2.
Pin: not recorded yet.

The first numbered version. Nothing changed in how citations are checked; the
script now says which version it is: in Settings, in copied reports, and
in comments left on the talk page from a result.

It starts at 4 because it runs the fourth version of the verdict prompt, so
the first number counts verdict changes from the start. For its first few
days it was shown as 1.0; that was the same version.

## Before 4.0

Earlier revisions carry no number. These are the changes that altered verdicts,
to help find a revision in the page history by date:

| Date | Change |
|---|---|
| 2026-11-17 | Prompt v4: the model quotes the source passage before it decides. |
| 2026-11-15 | Prompt v3: the model is also shown the citation as written in the article, the source URL and today's date. |
| 2026-10-21 | Lift Wing's model changed from Qwen3.6-27B to Qwen3.8-27B. |

## Releasing a version (maintainers)

1. In `core/release.js`, set `SCRIPT_VERSION` and add an entry at the top of
   `RELEASES`, and the same entry to `RELEASED` in `tests/release.test.js`.
   First number up if the verdict prompt (`PROMPT_VERSION`), the default
   provider or its model changed; second number up otherwise. Never edit a
   released entry.
2. Add the version above with what changed, in words an editor uses.
3. `npm run build && npm test`. `tests/release.test.js` fails if the entry
   doesn't match the prompts and model the script ships, or if a verdict
   change kept the first number.
4. Merge. Once USync has written the page, take the revision id of that edit
   from the page history, add the version's pin line here, and tag the merge
   commit `v<version>`.

Not every merge needs a version. Changes that reach no user (benchmark, batch
pipeline, docs) don't; a run of small fixes can share one.
