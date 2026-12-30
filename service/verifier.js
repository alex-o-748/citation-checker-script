// Stage 4 of the batch pipeline: turns a claim + already-fetched source (what
// service/claim-extractor.js produces) into a verdict. Deliberately thin — every
// piece of actual logic already exists in core/ and is shared with the
// userscript and CLI; this module is the retry wiring, the halt rule, and
// the mapping into a plain result object.
//
// verifyCitation() is the solo (one-source-per-claim) path. verifyGroup() is
// the adjacent-group collective path, added once core/groups.js existed to
// share the dedup/skip/merge rules with the userscript — see that module's
// header, and docs/design-plans/2026-08-22-batch-verification-and-persistence.md
// §2 for why the two were built in that order. Nothing in this repo calls
// verifyGroup() yet: no runner joins the full six-stage pipeline
// (docs/design-plans/2026-08-24-csv-deliverable-and-component-names.md, G1),
// and benchmark/dataset.json, the replay corpus service/run-replay.js drives,
// has no grouped citations to exercise it against. It is tested in isolation
// so the sweep runner has correct logic to call once it exists.

import {
    generateSystemPrompt, generateUserPrompt, extractSourceText,
    generateGroupSystemPrompt, generateGroupUserPrompt, assembleGroupSources, todayIsoDate,
    withCommentLanguage,
} from '../core/prompts.js';
import { callProviderAPI, groupMaxTokens } from '../core/providers.js';
import { parseVerificationResult } from '../core/parsing.js';
import { canonicalizeVerdict, SKIPPED_VERDICT } from '../core/verdicts.js';
import { isClaimTooShort, CLAIM_TOO_SHORT } from '../core/claim.js';
import { verifyQuote } from '../core/quote.js';
import { withRetry, isSourceTooLargeError } from '../core/retry.js';
import { groupSourceEntries, shouldSkipCollective, hasUnreadSource } from '../core/groups.js';
import { runLeadCheck, generateLeadSystemPrompt } from '../core/lead-check.js';
import { runUncitedCheck, generateUncitedSystemPrompt, withUncitedCommentLanguage } from '../core/uncited-check.js';
import { runKnowledgeCheck } from '../core/knowledge-check.js';
import { sourceCacheKey } from './claim-extractor.js';

// Thrown when the model call fails with 401/402/403. Distinct from a
// context-length failure (below), which is data-dependent — specific to
// this one citation's source, not evidence every future call is doomed —
// and from every other failure, which halts the whole batch: a runner must
// halt on THIS one rather than record it as a per-citation failure — see
// isAuthOrBillingError's doc comment for why.
export class ProviderAuthError extends Error {
    constructor(message, { status, cause } = {}) {
        super(message);
        this.name = 'ProviderAuthError';
        this.status = status;
        if (cause) this.cause = cause;
    }
}

const AUTH_BILLING_STATUSES = new Set([401, 402, 403]);

// Matches the status code core/providers.js embeds in its thrown message
// (e.g. "PublicAI API request failed (402): ...", or Claude's bare
// "API request failed (401): ..."). Narrower than cli/verify.js's
// classifyProviderError, which buckets every 4xx together for an exit code —
// this only flags the three statuses that mean "stop the whole run", per the
// real incident docs/design-plans/2026-08-07-batch-source-checks-for-edit-suggestions.md
// §5 describes: a spent PublicAI wallet balance produced 31 silently-wrong
// SOURCE UNAVAILABLE rows in one benchmark run because nothing halted the loop.
export function isAuthOrBillingError(error) {
    const match = (error?.message || '').match(/\((\d{3})\)/);
    return match ? AUTH_BILLING_STATUSES.has(Number(match[1])) : false;
}

// Binds a provider config into a (systemPrompt, userContent) => {text, usage}
// function, so verifyCitation() itself never sees provider names, API keys,
// or worker bases — the same seam the planned core/verify-run.js orchestrator
// (docs/design-plans/2026-08-10-track-c-orchestration-extraction.md) would
// use for makeVerifiers(). Runners construct one of these per provider and
// pass it in.
//
// `routerKey` defaults to LLM_ROUTER_KEY, so every runner built on this (the
// sweep, rechecks, replay) is exempt from tf-llm-router's anonymous limit
// when the envvar is set. core/providers.js sends it to the router only.
export function makeModelCaller({ provider, apiKey, model, workerBase, routerKey = process.env.LLM_ROUTER_KEY }) {
    if (!provider) throw new TypeError('makeModelCaller requires a provider name');
    // `kind: 'group'` raises the output budget for a collective check
    // (core/providers.js's groupMaxTokens()), and `kind: 'lead'` /
    // `'uncited'` / `'knowledge'` for the lead, uncited-text and knowledge checks, which each weigh
    // several sentences in one call; anything else keeps the provider's
    // default.
    return (systemPrompt, userContent, { kind } = {}) => callProviderAPI(provider, {
        apiKey,
        model,
        systemPrompt,
        userContent,
        ...(['group', 'lead', 'uncited', 'knowledge'].includes(kind) && groupMaxTokens(provider) ? { maxTokens: groupMaxTokens(provider) } : {}),
        ...(workerBase ? { workerBase } : {}),
        ...(routerKey ? { routerKey } : {}),
    });
}

/**
 * Verifies one claim against one already-fetched source.
 *
 * `source` is the shape service/claim-extractor.js's resolveSource() returns:
 * { content, status, error, unavailableReason }. A missing `content` (no
 * URL, or the fetch failed) short-circuits to SOURCE UNAVAILABLE without
 * calling the model — matching main.js's and service/claim-extractor.js's existing
 * "nothing to verify" handling, and the maintainer's 2026-08-20 decision
 * that these rows are still worth storing (docs/design-plans/
 * 2026-08-17-toolsdb-findings-store.md, "Design question, resolved").
 *
 * `source_quote` / `quote_status` are computed and returned on every row
 * regardless of verdict — mirroring core/worker.js's logVerification(), not
 * the UI's display-time filtering, per CLAUDE.md's "Source quotes are
 * verified before they are shown": the log/store layer keeps what the UI
 * hides, because a not-found quote is exactly the row worth inspecting later.
 *
 * A claim too short to check (core/claim.js's isClaimTooShort()) returns
 * `verdict: 'SKIPPED'`, `reasonType: 'claim_too_short'` without calling the
 * model, and takes precedence over a missing source.
 *
 * Throws ProviderAuthError on a 401/402/403 from the model call. Callers
 * (runners) must halt the whole batch on this rather than record it as a
 * per-citation failure.
 *
 * A prompt that exceeds the model's context window (vLLM/Lift Wing's
 * "maximum context length" validation error) does NOT throw — it's
 * data-dependent and permanent for this one citation's source, unrelated to
 * whether any other citation will succeed, so it's returned as a normal
 * `verdict: 'ERROR'` result instead, same as the no-content short-circuit
 * above. core/retry.js declines to retry it for the same reason (the same
 * oversized prompt fails identically every time).
 *
 * `articleLangCode` (from core/wikipedia.js's langCodeForWiki(), derived from
 * --wiki) is passed to core/prompts.js's withCommentLanguage() as BOTH its
 * `lang` and `articleLangCode` params — unlike main.js, which keeps those
 * separate because a UI-language user can be reading an article in a
 * different language, the batch pipeline has no UI at all and knows the
 * swept wiki's language with certainty, so a ru/fr/es sweep gets the curated
 * "Write in Russian (русский)" instruction rather than settling for the
 * generic "match the source" fallback. This batch path had no comment
 * localization at all before 2026-09-13's ruwiki pilot.
 *
 * `citationText` (the footnote's text, service/claim-extractor.js's
 * `referenceText`), `sourceUrl` (the cited URL) and `today` (YYYY-MM-DD,
 * defaulting to the local date) tell the model what the source is — see
 * core/prompts.js's generateUserPrompt(). All optional.
 */
export async function verifyCitation(claimText, source, {
    callModel,
    signal,
    retry = {},
    articleLangCode,
    citationText = null,
    sourceUrl = null,
    today = todayIsoDate(),
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('verifyCitation requires a callModel(systemPrompt, userContent) function');
    }

    // Checked before the source: a claim too short to check is skipped
    // whether or not its source was fetched (claim-extractor.js doesn't fetch
    // one for it). Recorded as a row rather than dropped, so a reader can see
    // which citations the sweep passed over and why.
    if (isClaimTooShort(claimText)) {
        return {
            verdict: SKIPPED_VERDICT,
            supportScore: null,
            reasonType: CLAIM_TOO_SHORT,
            rationale: null,
            sourceQuote: null,
            quoteStatus: null,
            usage: null,
            fetchStatus: null,
        };
    }

    if (!source?.content) {
        return {
            verdict: 'SOURCE UNAVAILABLE',
            supportScore: null,
            // The one thing a reader of a SOURCE UNAVAILABLE row wants to
            // know is which kind it is: the citation has no URL at all
            // ('no_url' — an editor's problem, nothing to fetch) or the
            // fetch failed ('fetch_failed' — the tool's problem, or a
            // paywall). service/claim-extractor.js's resolveSource() already
            // works that out; it used to be dropped here and the row went out
            // with an empty reason_type, indistinguishable between the two.
            // A pipeline-level code in a field otherwise carrying the model's
            // own vocabulary follows the 'source_too_large' precedent below.
            reasonType: source?.unavailableReason ?? null,
            rationale: null,
            sourceQuote: null,
            quoteStatus: null,
            usage: null,
            fetchStatus: source?.status ?? null,
        };
    }

    const systemPrompt = withCommentLanguage(generateSystemPrompt(), { lang: articleLangCode, articleLangCode });
    const userContent = generateUserPrompt(claimText, source.content, { citation: citationText, sourceUrl, today });

    const retryOptions = { ...retry };
    if (signal && !retryOptions.shouldAbort) {
        retryOptions.shouldAbort = () => Boolean(signal.aborted);
    }

    let response;
    try {
        response = await withRetry(() => callModel(systemPrompt, userContent), retryOptions);
    } catch (error) {
        if (isAuthOrBillingError(error)) {
            const status = Number((error.message || '').match(/\((\d{3})\)/)?.[1]) || null;
            throw new ProviderAuthError(error.message, { status, cause: error });
        }
        // Data-dependent, per-citation, and permanent for this exact source
        // — retrying (core/retry.js already declined to) or halting the
        // whole batch over it would both be wrong; recorded as a normal
        // (non-throwing) result instead, same as the no-content
        // short-circuit above, so a runner just moves on to the next task.
        if (isSourceTooLargeError(error)) {
            return {
                verdict: 'ERROR',
                supportScore: null,
                reasonType: 'source_too_large',
                rationale: `Source too large to verify: ${error.message}`,
                sourceQuote: null,
                quoteStatus: null,
                usage: null,
                fetchStatus: source.status ?? null,
            };
        }
        throw error;
    }

    const parsed = parseVerificationResult(response.text);
    const verdict = canonicalizeVerdict(parsed.verdict) || parsed.verdict;
    const quote = verifyQuote(extractSourceText(source.content), parsed.source_quote);

    return {
        verdict,
        supportScore: parsed.support_score ?? null,
        reasonType: parsed.reason_type || null,
        rationale: parsed.comments || null,
        sourceQuote: parsed.source_quote || null,
        quoteStatus: quote.status,
        usage: response.usage ?? null,
        fetchStatus: source.status ?? null,
    };
}

/**
 * The combined source text a group's collective check reads, or null when at
 * most one member source has usable text (the group is skipped). Shared by
 * verifyGroup() and the severity pass (service/severity-assessor.js), which
 * must read exactly the text the verdict was reached on.
 */
export function assembleGroupText(members) {
    const entries = groupEntries(members);
    if (shouldSkipCollective(entries)) return null;
    return assembleGroupSources(entries).text;
}

/**
 * Whether a source cited for the group's claim could not be fetched — the
 * severity pass discounts absence for the group's combined finding and for
 * each member's own finding alike (core/groups.js's hasUnreadSource()).
 */
export function groupHasUnreadSource(members) {
    return hasUnreadSource(groupEntries(members));
}

function groupEntries(members) {
    // Dedupe by cache key so a source cited twice in the group (named refs)
    // is sent once, with both citation numbers on its label. Each member
    // already carries its own resolved `source` (processArticle() resolved
    // it per-citation against a shared cache), so — unlike the userscript,
    // which looks members up in a live sourceCache — this reads straight off
    // the member.
    return groupSourceEntries(members, m => ({
        key: m.url ? sourceCacheKey(m.url, m.pageNum) : `__nourl_${m.citationNumber}`,
        url: m.url || null,
        citation: m.referenceText ?? null,
        content: m.source?.content ?? null,
        error: m.source?.error ?? null,
        status: m.source?.status ?? null,
        // Set by run-sweep.js once the member's own check is in
        // (core/groups.js's isJudgedUnavailable()).
        judgedUnavailable: Boolean(m.judgedUnavailable),
    }));
}

/**
 * Verifies one adjacent-citation group's collective (multi-source) claim.
 *
 * `members` are one group's citations, in the shape
 * service/claim-extractor.js's processArticle() produces (each carrying a
 * resolved `source`), pre-filtered to a single `groupId` and sorted by
 * `groupIndex` — the caller's job, since a runner iterating a flat citations
 * array already knows how to group them (`citations.filter(c => c.groupId
 * === id)`).
 *
 * Uses core/groups.js for the dedup and skip rules, so this computes the
 * same group unit the userscript's verifyGroupCollective() does. Returns
 * `{ skipped: true, groupId }` when at most one member source has usable
 * text — the same placeholder shape main.js's reportGroupResults holds for a
 * skipped group, and what core/groups.js's mergeReportUnits() expects to
 * find there. Otherwise returns the same shape verifyCitation() does, plus
 * `groupId` and `memberCitationNumbers`.
 *
 * Throws ProviderAuthError on a 401/402/403, same as verifyCitation() —
 * callers must halt the whole batch on this rather than record it as a
 * per-group failure. A context-length failure, same as verifyCitation(),
 * does not throw — returned as `{ skipped: false, verdict: 'ERROR', ... }`.
 */
export async function verifyGroup(members, {
    callModel,
    signal,
    retry = {},
    articleLangCode,
    today = todayIsoDate(),
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('verifyGroup requires a callModel(systemPrompt, userContent) function');
    }
    if (!Array.isArray(members) || members.length === 0) {
        throw new TypeError('verifyGroup requires a non-empty array of group members');
    }

    const groupId = members[0].groupId;
    const claimText = members[0].claimText;
    const memberCitationNumbers = members.map(m => m.citationNumber);

    // Every member of a group shares one claim (core/claim.js walks back
    // past adjacent refs), so a too-short claim skips the whole group; each
    // member's own SKIPPED row already records it.
    if (isClaimTooShort(claimText)) {
        return { skipped: true, groupId };
    }

    // With at most one usable source the collective verdict would just
    // restate the solo one, so skip the model call entirely.
    const assembledText = assembleGroupText(members);
    if (assembledText === null) {
        return { skipped: true, groupId };
    }

    const systemPrompt = withCommentLanguage(generateGroupSystemPrompt(), { lang: articleLangCode, articleLangCode });
    const userContent = generateGroupUserPrompt(claimText, assembledText, { today });

    const retryOptions = { ...retry };
    if (signal && !retryOptions.shouldAbort) {
        retryOptions.shouldAbort = () => Boolean(signal.aborted);
    }

    let response;
    try {
        response = await withRetry(() => callModel(systemPrompt, userContent, { kind: 'group' }), retryOptions);
    } catch (error) {
        if (isAuthOrBillingError(error)) {
            const status = Number((error.message || '').match(/\((\d{3})\)/)?.[1]) || null;
            throw new ProviderAuthError(error.message, { status, cause: error });
        }
        // See verifyCitation()'s matching branch: data-dependent and
        // permanent for this exact group's assembled sources, not evidence
        // the batch itself is broken.
        if (isSourceTooLargeError(error)) {
            return {
                skipped: false,
                groupId,
                memberCitationNumbers,
                verdict: 'ERROR',
                supportScore: null,
                reasonType: 'source_too_large',
                rationale: `Source too large to verify: ${error.message}`,
                sourceQuote: null,
                quoteStatus: null,
                usage: null,
            };
        }
        throw error;
    }

    const parsed = parseVerificationResult(response.text);
    const verdict = canonicalizeVerdict(parsed.verdict) || parsed.verdict;
    // The group quote is checked against the assembled text of every source
    // in the group, so a verbatim quote from any one of them verifies —
    // matching main.js's buildQuoteView(parsed, assembledText).
    const quote = verifyQuote(extractSourceText(assembledText), parsed.source_quote);

    return {
        skipped: false,
        groupId,
        memberCitationNumbers,
        verdict,
        supportScore: parsed.support_score ?? null,
        reasonType: parsed.reason_type || null,
        rationale: parsed.comments || null,
        sourceQuote: parsed.source_quote || null,
        quoteStatus: quote.status,
        usage: response.usage ?? null,
    };
}

/**
 * The lead check for one article: every lead sentence against its body
 * (core/lead-check.js's runLeadCheck()), with the comment-language directive
 * the verdict calls get.
 *
 * `lead` is service/claim-extractor.js's `article.lead`: `{ sentences, body }`.
 *
 * Same error contract as verifyCitation(): a 401/402/403 throws
 * ProviderAuthError so the runner halts. Any other failure of a call goes to
 * `onChunkError` (the runner's transient-failure policy), which returns the
 * reason to record that chunk's sentences under, or nothing to throw.
 */
export async function verifyLead(lead, {
    callModel,
    articleTitle,
    chunkSize,
    signal,
    retry = {},
    articleLangCode,
    onChunkError,
    pause,
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('verifyLead requires a callModel(systemPrompt, userContent) function');
    }
    const retryOptions = { ...retry };
    if (signal && !retryOptions.shouldAbort) {
        retryOptions.shouldAbort = () => Boolean(signal.aborted);
    }
    const systemPrompt = withCommentLanguage(generateLeadSystemPrompt(), { lang: articleLangCode, articleLangCode });
    return runLeadCheck({ sentences: lead?.sentences, body: lead?.body, articleTitle }, {
        callModel,
        systemPrompt,
        chunkSize,
        retry: retryOptions,
        pause,
        shouldAbort: signal ? () => Boolean(signal.aborted) : undefined,
        onChunkError: error => {
            if (isAuthOrBillingError(error)) {
                const status = Number((error.message || '').match(/\((\d{3})\)/)?.[1]) || null;
                throw new ProviderAuthError(error.message, { status, cause: error });
            }
            return typeof onChunkError === 'function' ? onChunkError(error) : null;
        },
    });
}

/**
 * The uncited-text check for one article: its uncited body sentences against
 * the model's own knowledge (core/uncited-check.js's runUncitedCheck()), with
 * the comment-language directive for the wiki.
 *
 * `uncited` is service/claim-extractor.js's `article.uncited`.
 *
 * Same error contract as verifyLead(): a 401/402/403 throws
 * ProviderAuthError so the runner halts; any other failure of a call goes to
 * `onChunkError`, which returns the reason to record that call's sentences
 * under, or nothing to throw.
 */
export async function verifyUncited(uncited, {
    callModel,
    articleTitle,
    chunkSize,
    maxFindings,
    signal,
    retry = {},
    articleLangCode,
    onChunkError,
    pause,
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('verifyUncited requires a callModel(systemPrompt, userContent) function');
    }
    const retryOptions = { ...retry };
    if (signal && !retryOptions.shouldAbort) {
        retryOptions.shouldAbort = () => Boolean(signal.aborted);
    }
    const systemPrompt = withUncitedCommentLanguage(generateUncitedSystemPrompt(), { lang: articleLangCode, articleLangCode });
    return runUncitedCheck({ uncited, articleTitle }, {
        callModel,
        systemPrompt,
        chunkSize,
        ...(maxFindings !== undefined ? { maxFindings } : {}),
        retry: retryOptions,
        pause,
        shouldAbort: signal ? () => Boolean(signal.aborted) : undefined,
        onChunkError: error => {
            if (isAuthOrBillingError(error)) {
                const status = Number((error.message || '').match(/\((\d{3})\)/)?.[1]) || null;
                throw new ProviderAuthError(error.message, { status, cause: error });
            }
            return typeof onChunkError === 'function' ? onChunkError(error) : null;
        },
    });
}

/**
 * The knowledge check for one article's flagged claims: the uncited-text
 * check's prompt and sequence, applied to cited claims a first verdict
 * flagged (core/knowledge-check.js's runKnowledgeCheck()), with the
 * comment-language directive for the wiki.
 *
 * `claims` are `{ key, claimText, sectionTitle, paragraphText }`, in article
 * order; `opening` is the article's opening paragraph
 * (service/claim-extractor.js's `article.uncited.opening`). The model sees
 * those and the title, never a source, verdict or rationale.
 *
 * Same error contract as verifyUncited().
 */
export async function verifyKnowledge(claims, {
    callModel,
    articleTitle,
    opening,
    chunkSize,
    signal,
    retry = {},
    articleLangCode,
    onChunkError,
    pause,
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('verifyKnowledge requires a callModel(systemPrompt, userContent) function');
    }
    const retryOptions = { ...retry };
    if (signal && !retryOptions.shouldAbort) {
        retryOptions.shouldAbort = () => Boolean(signal.aborted);
    }
    const systemPrompt = withUncitedCommentLanguage(generateUncitedSystemPrompt(), { lang: articleLangCode, articleLangCode });
    return runKnowledgeCheck({ claims, articleTitle, opening }, {
        // Told apart from the uncited check's calls in logs and tests; the
        // same output budget.
        callModel: (system, user, options = {}) => callModel(system, user, { ...options, kind: 'knowledge' }),
        systemPrompt,
        chunkSize,
        retry: retryOptions,
        pause,
        shouldAbort: signal ? () => Boolean(signal.aborted) : undefined,
        onChunkError: error => {
            if (isAuthOrBillingError(error)) {
                const status = Number((error.message || '').match(/\((\d{3})\)/)?.[1]) || null;
                throw new ProviderAuthError(error.message, { status, cause: error });
            }
            return typeof onChunkError === 'function' ? onChunkError(error) : null;
        },
    });
}
