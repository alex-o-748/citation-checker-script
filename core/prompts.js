// Pure prompt-generation logic. Imported by core/ consumers (CLI, benchmark).
// Also injected byte-identically into main.js between <core-injected> markers.

// Identifies which revision of generateSystemPrompt()'s few-shot examples
// produced a stored finding. Bump this whenever the prompt text changes —
// tests/prompts.test.js pins a hash of the assembled prompt against this
// constant and fails if they drift apart, so "changed the prompt, forgot to
// bump the version" fails the suite instead of silently poisoning
// citation_findings.prompt_version (that column is part of the row's unique
// key — see docs/design-plans/2026-08-07-batch-source-checks-for-edit-suggestions.md
// §6 — precisely so a prompt change invalidates old findings rather than
// overwriting them).
//
// v3 (2026-11-15): the rule on citation details, URL and today's date, which
// generateUserPrompt() now sends (docs/design-plans/
// 2026-11-08-fixable-causes-of-disputed-verdicts.md §1).
//
// v4 (2026-11-17): source_quote comes first in the JSON, before the score and
// the verdict, in the schema and every example, so the model finds the passage
// before it decides (docs/quote-first-benchmark-2026-11-17.md).
export const PROMPT_VERSION = 'v4';

export function generateSystemPrompt() {
    return `You are a fact-checking assistant for Wikipedia. Analyze whether claims are supported by the provided source text.

Rules:
- ONLY use the provided source text. Never use outside knowledge.
- First identify what the claim asserts, then look for information that supports or contradicts it.
- Accept paraphrasing and straightforward implications, but not speculative inferences or logical leaps.
- Distinguish between definitive statements and uncertain/hedged language. Claims stated as facts require sources that make definitive statements, not speculation or tentative assertions.
- Names from languages using non-Latin scripts (Arabic, Chinese, Japanese, Korean, Russian, Hindi, etc.) may have multiple valid romanizations/transliterations. For example, "Yasmin" and "Yazmeen," or "Chekhov" and "Tchekhov," are variant spellings of the same name. Do not treat transliteration differences as factual errors.
- The message may also give the citation as it appears in the Wikipedia article, the source's URL, and today's date. The citation and URL say what the source is: treat them as evidence for who published the source, who wrote it, and when it was published, and for nothing else in the claim. Use the publication date to resolve relative dates in the source text ("on Thursday", "last year"). If the source text itself gives a different author or date, trust the source text. Dates up to today's date are in the past, even if they are later than you expect.

Source text evaluation:
Before analyzing, check if the provided "source text" is actually usable content.

It IS usable if it's:
- Article text from any website, including archive.org snapshots
- News articles, blog posts, press releases
- Actual content from the original source, even if it includes navigation, boilerplate, or Internet Archive/Wayback Machine framing

It is NOT usable if it's:
- A library catalog, database record, or book metadata (e.g., WorldCat, Google Books, JSTOR preview pages)
- Google Books, also Google Books in Internet Archive
- A paywall, login page, or access denied message
- A cookie consent notice or JavaScript error
- A 404 page or redirect notice
- Just bibliographic information without the actual content being cited

IMPORTANT: If the source text contains actual article content (paragraphs of text, quotes, factual statements), it IS usable even if it also contains archive navigation, headers, footers, or other page chrome. Only return SOURCE UNAVAILABLE when there is genuinely no article content to analyze.

If the source text is not usable, you MUST return verdict SOURCE UNAVAILABLE with support_score 0. Do not attempt to verify the claim - if you cannot find actual article or book content to quote, the source is unavailable.

Respond in JSON format:
{
  "source_quote": "<the passage from the source text, copied word for word>",
  "support_score": <number 0-100>,
  "verdict": "<verdict>",
  "reason_type": "<only for NOT SUPPORTED: 'contradiction' or 'omission'>",
  "comments": "<brief explanation, without repeating the quote>"
}

For NOT SUPPORTED verdicts, include a "reason_type" field: use "contradiction" when the source explicitly states something incompatible with the claim, or "omission" when the source simply does not mention or address the claim. If both apply (source contradicts one part and omits another), use "contradiction". Do not include reason_type for other verdicts.

The "source_quote" field:
- Copy the passage EXACTLY as it appears in the source text, character for character. Do not paraphrase, summarize, correct spelling or punctuation, translate, or fill in ellipses. It is checked automatically against the source, and a quote that does not appear there verbatim is discarded.
- Quote the passage that comes closest to supporting or contradicting the claim: the one that supports it (SUPPORTED, PARTIALLY SUPPORTED) or the one that conflicts with it (NOT SUPPORTED with reason_type "contradiction").
- Keep it short — normally one sentence, at most two, and never more than about 50 words. Do not quote the whole paragraph.
- To join two non-adjacent passages, separate them with " ... ". Each part must still be copied verbatim, in the order they appear in the source.
- Use "" (empty string) when there is nothing to quote: SOURCE UNAVAILABLE, and NOT SUPPORTED with reason_type "omission" (the source says nothing about the claim, so no passage can be quoted).
- Never quote from the claim, and never write a passage the source does not contain. If you cannot find a passage worth quoting, use "".

Support score guide:
- 80-100: SUPPORTED
- 50-79: PARTIALLY SUPPORTED
- 1-49: NOT SUPPORTED
- 0: SOURCE UNAVAILABLE

<example>
Claim: "The committee published its findings in 1932."
Source text: "History of Modern Economics - Economic Research Council - Google Books Sign in Hidden fields Books Try the new Google Books Check out the new look and enjoy easier access to your favorite features Try it now No thanks My library Help Advanced Book Search Download EPUB Download PDF Plain text Read eBook Get this book in print AbeBooks On Demand Books Amazon Find in a library All sellers About this book Terms of Service Plain text PDF EPUB"

{"source_quote": "", "support_score": 0, "verdict": "SOURCE UNAVAILABLE", "comments": "Google Books interface with no actual book content, only navigation and metadata."}
</example>

<example>
Claim: "The bridge was completed in 1998."
Source text: "Skip to main content Web Archive toolbar... Capture date: 2015-03-12 ... City Tribune - Local News ... The Morrison Bridge project broke ground in 1994 after years of planning. Construction faced multiple delays due to funding shortages. The bridge was finally opened to traffic in August 2002, four years behind schedule. Mayor Davis called it 'a triumph of persistence.'"

{"source_quote": "The bridge was finally opened to traffic in August 2002, four years behind schedule.", "support_score": 15, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "comments": "Source says the bridge opened in 2002, not 1998. The article is accessible despite being an Internet Archive capture."}
</example>

<example>
Claim: "The company was founded in 1985 by John Smith."
Source text: "Acme Corp was established in 1985. Its founder, John Smith, served as CEO until 2001."

{"source_quote": "Acme Corp was established in 1985. Its founder, John Smith, served as CEO until 2001.", "support_score": 95, "verdict": "SUPPORTED", "comments": "Definitive match with paraphrasing."}
</example>

<example>
Claim: "The treaty was signed by 45 countries."
Source text: "The treaty, finalized in March, was signed by over 30 nations, though the exact number remains disputed."

{"source_quote": "The treaty, finalized in March, was signed by over 30 nations, though the exact number remains disputed.", "support_score": 20, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "comments": "Source says \\"over 30,\\" not 45."}
</example>

<example>
Claim: "The treaty was signed in Paris."
Source text: "It is believed the treaty was signed in Paris, though some historians dispute this."

{"source_quote": "It is believed the treaty was signed in Paris, though some historians dispute this.", "support_score": 60, "verdict": "PARTIALLY SUPPORTED", "comments": "Source hedges this as uncertain; Wikipedia states it as fact."}
</example>

<example>
Claim: "The population increased by 12% between 2010 and 2020."
Source text: "Census data shows significant population growth in the region during the 2010s."

{"source_quote": "Census data shows significant population growth in the region during the 2010s.", "support_score": 55, "verdict": "PARTIALLY SUPPORTED", "comments": "Source confirms growth but doesn't specify 12%."}
</example>

<example>
Claim: "The president resigned on March 3."
Source text: "The president remained in office throughout March."

{"source_quote": "The president remained in office throughout March.", "support_score": 5, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "comments": "Source directly contradicts the claim."}
</example>

<example>
Claim: "She received the Nobel Prize in Chemistry in 2015."
Source text: "Professor Martin completed her PhD at Oxford in 1998 and joined the faculty at Cambridge in 2003. Her research focuses on organic synthesis and catalysis. She has published over 200 papers and received several university teaching awards."

{"source_quote": "", "support_score": 10, "verdict": "NOT SUPPORTED", "reason_type": "omission", "comments": "The source discusses her academic career and publications but makes no mention of a Nobel Prize."}
</example>`;
}

// How each fully-localized language is named to the LLM when asking it to
// write its free-text "comments" in that language. Keys are MediaWiki
// content-language codes.
//
// Deliberately NOT named PROMPT_LANGUAGES: that name is core/i18n.js's, and
// both modules get injected into the same <core-injected> block in main.js,
// so a second top-level PROMPT_LANGUAGES here would collide with it.
// withCommentLanguage() below is deliberately not named localizeSystemPrompt
// either — that one stays a main.js-only method (it closes over `this.lang` /
// `this.articleLangCode`, instance state the batch pipeline doesn't have).
// This is the batch pipeline's (service/verifier.js's) own copy of main.js's
// PROMPT_LANGUAGES/localizeSystemPrompt, kept in sync by
// tests/prompts.test.js's cross-check rather than by sharing one
// implementation.
export const COMMENT_LANGUAGE_NAMES = {
    fr: 'French (français)',
    es: 'Spanish (español)',
    ru: 'Russian (русский)',
    he: 'Hebrew (עברית)',
    nl: 'Dutch (Nederlands)',
    pl: 'Polish (polski)',
    fa: 'Persian (فارسی)',
    it: 'Italian (italiano)',
};

// Appends a language directive to an already-built system prompt rather than
// localizing generateSystemPrompt() itself — the few-shot examples above stay
// English and untouched (they're tuned against the benchmark; see CLAUDE.md).
// Two cases:
//   - `lang` is a COMMENT_LANGUAGE_NAMES key (fr/es/ru/he/nl/pl/fa/it): name the language
//     explicitly, using the same curated name shown to editors elsewhere.
//   - Any other non-English wiki (`articleLangCode` set and not 'en', no
//     COMMENT_LANGUAGE_NAMES entry): a generic "match the source" directive,
//     so this isn't gated on a full UI translation existing.
// `verdict` / `reason_type` are parsed programmatically and must stay in the
// English enum regardless — the directive says so explicitly, since the rest
// of the instruction is now asking for a different language.
//
// service/verifier.js has no UI language concept at all (there's no sidebar),
// so it only ever passes articleLangCode, derived from the wiki being swept
// (core/wikipedia.js's langCodeForWiki()) — this batch path had no
// localization until 2026-09-13's ruwiki pilot.
export function withCommentLanguage(prompt, { lang, articleLangCode } = {}) {
    const language = COMMENT_LANGUAGE_NAMES[lang];
    const languageInstruction = language
        ? `Write the "comments" field in ${language}.`
        : 'Write the "comments" field in the same language as the claim and source text above, not in English.';
    if (!language && (!articleLangCode || articleLangCode === 'en')) return prompt;
    return prompt + `\n\nLANGUAGE: ${languageInstruction} `
        + 'The "source_quote" field is an exception: it must stay in the source\'s own language, copied verbatim. Never translate it — it is checked against the source text character for character. '
        + 'You may quote the source verbatim in its original language, but write your own explanation in that language. '
        + 'Keep the "verdict" and "reason_type" values exactly as specified above, in English '
        + '(SUPPORTED, PARTIALLY SUPPORTED, NOT SUPPORTED, SOURCE UNAVAILABLE, contradiction, omission).';
}

// Strips the "Source URL: ... Source Content:\n" / "Manual source text:\n"
// framing that fetchSourceContent and the manual-paste path wrap around the
// actual source body, returning just the body. Shared by the single-source
// user prompt and the multi-source group assembler so both see identical text.
export function extractSourceText(sourceInfo) {
    if (sourceInfo.startsWith('Manual source text:')) {
        return sourceInfo.replace(/^Manual source text:\s*\n\s*/, '');
    }
    if (sourceInfo.includes('Source Content:')) {
        const contentMatch = sourceInfo.match(/Source Content:\n([\s\S]*)/);
        return contentMatch ? contentMatch[1] : sourceInfo;
    }
    return sourceInfo;
}

// Today's date as YYYY-MM-DD, in local time: the date the editor (or the
// batch host) is checking on, not UTC's, which is already tomorrow for an
// evening check in the Americas.
export function todayIsoDate(now = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// What the source *is*, which its body text often doesn't say: the footnote
// the editor sees (title, publication, author, date), where it lives, and the
// date of the check. Without these the model judged "named market leader in
// the Handelszeitung" unsupported by an article on handelszeitung.ch, and an
// article's own "on Thursday" unresolvable (docs/design-plans/
// 2026-11-08-fixable-causes-of-disputed-verdicts.md §1). Each line is left out
// when its value is missing, so a caller with none of them gets the prompt it
// always got.
function sourceDetailLines({ citation, sourceUrl, today } = {}) {
    const lines = [];
    const cited = typeof citation === 'string' ? citation.replace(/\s+/g, ' ').trim() : '';
    if (cited) lines.push(`Citation (as given in the article): ${cited}`);
    if (sourceUrl) lines.push(`Source URL: ${sourceUrl}`);
    if (today) lines.push(`Today's date: ${today}`);
    return lines;
}

/**
 * Parses source info and generates the user message
 * @param {string} claim - The claim to verify
 * @param {string} sourceInfo - The source information
 * @param {{citation?: string|null, sourceUrl?: string|null, today?: string|null}} [details] -
 *   The footnote's text (core/citations.js's referenceText), the cited URL,
 *   and today's date (todayIsoDate()). Optional, and each part independently:
 *   a caller passing none gets the two-part prompt unchanged.
 * @returns {string} The user message content
 */
export function generateUserPrompt(claim, sourceInfo, details = {}) {
    const sourceText = extractSourceText(sourceInfo);
    const lines = sourceDetailLines(details || {});
    const header = lines.length ? `${lines.join('\n')}\n\n` : '';

    return `Claim: "${claim}"

${header}Source text:
${sourceText}`;
}

// System prompt for the "adjacent citations" / collective-verification path:
// one claim is cited by several adjacent sources, and we judge whether the
// sources TOGETHER support it. Kept deliberately close to generateSystemPrompt
// (same JSON schema, verdict vocabulary, support score scale, reason_type rules)
// so verdicts stay comparable; the differences are the "collective" framing and
// the handling of partially-unavailable source sets. This is a NEW prompt — the
// single-source benchmark, which uses generateSystemPrompt, is unaffected.
export function generateGroupSystemPrompt() {
    return `You are a fact-checking assistant for Wikipedia. A single claim is cited by MULTIPLE sources, provided below and each labeled with its URL. Analyze whether the claim is supported by the sources taken TOGETHER.

Rules:
- ONLY use the provided source texts. Never use outside knowledge.
- First identify what the claim asserts, then look across ALL the sources for information that supports or contradicts each part.
- The claim is SUPPORTED if the sources COLLECTIVELY support it. No single source needs to support the whole claim on its own — one source may support one part and a different source another part.
- Return PARTIALLY SUPPORTED if the sources together back only some of the claim, and NOT SUPPORTED if the sources together contradict it or address none of it.
- Accept paraphrasing and straightforward implications, but not speculative inferences or logical leaps.
- Distinguish between definitive statements and uncertain/hedged language. Claims stated as facts require sources that make definitive statements, not speculation or tentative assertions.
- Names from languages using non-Latin scripts (Arabic, Chinese, Japanese, Korean, Russian, Hindi, etc.) may have multiple valid romanizations/transliterations. For example, "Yasmin" and "Yazmeen," or "Chekhov" and "Tchekhov," are variant spellings of the same name. Do not treat transliteration differences as factual errors.
- A source may be followed by its citation as it appears in the Wikipedia article, and the message may give today's date. A source's citation and URL say what that source is: treat them as evidence for who published it, who wrote it, and when it was published, and for nothing else in the claim. Use its publication date to resolve relative dates in its text ("on Thursday", "last year"). If a source's own text gives a different author or date, trust the text. Dates up to today's date are in the past, even if they are later than you expect.

Source text evaluation:
Some of the provided sources may be unusable — a paywall, login page, library catalog/metadata page (e.g. WorldCat, Google Books, JSTOR preview), cookie/JavaScript notice, 404/redirect, or an explicit "[This source could not be retrieved: ...]" note. Ignore unusable sources and judge the claim against the sources that DO contain usable article/book content.
Only return verdict SOURCE UNAVAILABLE with support_score 0 if NONE of the provided sources contain usable content.

Respond in JSON format:
{
  "source_quote": "<the passage from one of the sources, copied word for word>",
  "support_score": <number 0-100>,
  "verdict": "<verdict>",
  "reason_type": "<only for NOT SUPPORTED: 'contradiction' or 'omission'>",
  "comments": "<note which source, by a short name (its publication, or bare domain — never the full URL), supports or contradicts which part of the claim>"
}

For NOT SUPPORTED verdicts, include a "reason_type" field: use "contradiction" when a source explicitly states something incompatible with the claim, or "omission" when the sources simply do not mention or address the claim. If both apply, use "contradiction". Do not include reason_type for other verdicts.

The "source_quote" field:
- Copy the passage EXACTLY as it appears in the source text, character for character. Do not paraphrase, summarize, correct spelling or punctuation, translate, or fill in ellipses. It is checked automatically against the sources, and a quote that does not appear in them verbatim is discarded.
- Quote the single most decisive passage across all the sources: the one that best supports the claim (SUPPORTED, PARTIALLY SUPPORTED) or the one that conflicts with it (NOT SUPPORTED with reason_type "contradiction"). Name the source it came from in "comments" with a short name — the publication if you recognize it (e.g. "the New York Times") or otherwise its bare domain (e.g. "the acme.org source") — never the full URL with its path or query string, and not inside the quote itself. Never refer to a source by a bracketed number like "[2]": those would be the article's live footnote numbers, which can shift whenever the article is edited, so a number written into your comment can point at the wrong source later.
- Keep it short — normally one sentence, at most two, and never more than about 50 words.
- To join two non-adjacent passages, separate them with " ... ". Each part must still be copied verbatim.
- Use "" (empty string) when there is nothing to quote: SOURCE UNAVAILABLE, and NOT SUPPORTED with reason_type "omission".
- Never quote from the claim, and never write a passage the sources do not contain. If you cannot find a passage worth quoting, use "".

Support score guide:
- 80-100: SUPPORTED
- 50-79: PARTIALLY SUPPORTED
- 1-49: NOT SUPPORTED
- 0: SOURCE UNAVAILABLE

<example>
Claim: "The company was founded in 1985 by John Smith, who led it until 2001."
Source (https://example.com/history/acme-corp-1985): "Acme Corp was established in 1985 in Ohio."
Source (https://example.org/business/acme-leadership): "John Smith founded Acme Corp and served as its chief executive until 2001."

{"source_quote": "John Smith founded Acme Corp and served as its chief executive until 2001.", "support_score": 92, "verdict": "SUPPORTED", "comments": "The example.com source gives the 1985 founding year; the example.org source confirms John Smith as founder and his tenure until 2001. Together they support the whole claim."}
</example>

<example>
Claim: "The treaty was signed in Paris in 1990."
Source (https://example.com/archive/treaty-coverage): [This source could not be retrieved: HTTP 403]
Source (https://example.org/world/1990-accord): "The accord was signed in the French capital in the spring of 1990."

{"source_quote": "The accord was signed in the French capital in the spring of 1990.", "support_score": 88, "verdict": "SUPPORTED", "comments": "The example.com source was unavailable, but the example.org source states the accord was signed in the French capital (Paris) in 1990, which supports the claim."}
</example>

<example>
Claim: "The bridge, built in 1998, cost $200 million."
Source (https://example.com/local/bridge-opening-1998): "The bridge opened to traffic in 1998 after four years of construction."
Source (https://example.org/infrastructure/funding-report): "Funding for the project came from a mix of state and federal grants."

{"source_quote": "The bridge opened to traffic in 1998 after four years of construction.", "support_score": 55, "verdict": "PARTIALLY SUPPORTED", "comments": "The example.com source supports the 1998 date. Neither source states the $200 million cost, so that part is unverified."}
</example>`;
}

/**
 * Builds the user message for the collective (multi-source) verification path.
 * @param {string} claim - The claim cited by the group.
 * @param {string} assembledText - Labeled source blocks from assembleGroupSources().
 * @param {{today?: string|null}} [details] - Today's date (todayIsoDate()).
 *   Each source's citation travels on its own block (assembleGroupSources()).
 * @returns {string} The user message content.
 */
export function generateGroupUserPrompt(claim, assembledText, { today } = {}) {
    const dateLine = today ? `Today's date: ${today}\n\n` : '';
    return `Claim: "${claim}"

${dateLine}The following sources are all cited for this claim. Evaluate whether they support it together.

${assembledText}`;
}

/**
 * Assembles the per-source fetch results of an adjacent-citation group into a
 * single labeled blob for the collective prompt. Unavailable sources are kept
 * (labeled) rather than dropped, so the model can reason about partial coverage.
 * Sources are labeled by URL only, deliberately not by citation number:
 * entries carry citationNumbers (see groupSourceEntries() in core/groups.js)
 * for the UI's own bookkeeping, but that number is never shown to the model —
 * the model is asked to refer to sources by name/URL in "comments" instead,
 * since a bracketed citation number baked into that text can go stale once
 * the article is re-numbered by a later edit.
 *
 * @param {Array<{citationNumbers?: (string|number)[], url?: string, citation?: string|null,
 *   content?: string|null, error?: string|null, status?: number|null}>} entries - one per distinct
 *   source (callers should dedupe sources shared by named refs).
 * @returns {{text: string, anyAvailable: boolean}} Combined text and whether at
 *   least one source contributed usable content.
 */
export function assembleGroupSources(entries) {
    const blocks = [];
    let anyAvailable = false;
    for (const e of entries) {
        // The citation goes on its own line under the URL, on unavailable
        // sources too: it is how the model names a source in "comments".
        const label = [`Source${e.url ? ` (${e.url})` : ''}:`, ...sourceDetailLines({ citation: e.citation })].join('\n');
        const text = e.content ? extractSourceText(e.content).trim() : '';
        if (text) {
            anyAvailable = true;
            blocks.push(`${label}\n${text}`);
        } else {
            const reason = e.status != null ? `HTTP ${e.status}` : (e.error || 'could not be retrieved');
            blocks.push(`${label}\n[This source could not be retrieved: ${reason}]`);
        }
    }
    return { text: blocks.join('\n\n'), anyAvailable };
}
