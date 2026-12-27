// Named versions of the userscript, so an editor can tell which one they run
// and pin one they got used to (CHANGELOG.md, "Pinning a version").
//
// The script deploys from `main` through USync, so every merge reaches every
// user the same day. Most merges change nothing an editor relies on; a few
// change the verdict a citation gets. A version number only helps if it says
// which kind a change is, so the number has two parts:
//
//   MAJOR  the same citation can get a different verdict: the verdict prompt
//          (PROMPT_VERSION) or the default provider or its model changed.
//          Someone who pinned 4.x keeps the verdicts they calibrated on.
//   MINOR  anything else that reaches users: features, fixes, wording, and
//          the prompts of the other checks (lead, severity, uncited), which
//          add findings beside the verdict without changing it.
//
// Changes that reach no user (benchmark, batch pipeline, docs) get no number.
//
// Numbering starts at 4.0, not 1.0, because the first number starts equal to
// the verdict prompt's (PROMPT_VERSION v4): 1.0 read as a first release of a
// tool long in use. From here it counts on its own, and a model change moves
// it too, so the two needn't stay equal. 4.0 was shown as 1.0 for its first
// days, before any pin was recorded.
//
// RELEASES is the record, newest first. tests/release.test.js holds it to the
// code: the newest entry must name the prompts and default model the script
// actually ships, and every entry of one major must share its verdict basis,
// so changing the prompt without a new major fails the suite. Released
// entries are history: add a new one, never edit an old one.
//
// Literal values only, no imports: inlined into main.js by
// scripts/sync-main.js, and read by tests.

export const SCRIPT_VERSION = '4.2';

export const CHANGELOG_URL = 'https://github.com/alex-o-748/citation-checker-script/blob/main/CHANGELOG.md';

export const RELEASES = Object.freeze([
    Object.freeze({
        version: '4.2',
        date: '2026-12-27',
        prompt: 'v4',
        provider: 'liftwing',
        model: 'llm-qwen38-27b',
        checks: Object.freeze({ lead: 'l1', severity: 's1', uncited: 'u2' }),
    }),
    Object.freeze({
        version: '4.1',
        date: '2026-12-26',
        prompt: 'v4',
        provider: 'liftwing',
        model: 'llm-qwen38-27b',
        checks: Object.freeze({ lead: 'l1', severity: 's1', uncited: 'u2' }),
    }),
    Object.freeze({
        version: '4.0',
        date: '2026-12-15',
        // The verdict basis: what decides a citation's verdict by default.
        prompt: 'v4',
        provider: 'liftwing',
        model: 'llm-qwen38-27b',
        // The other checks' prompts. A change here is a minor version.
        checks: Object.freeze({ lead: 'l1', severity: 's1', uncited: 'u2' }),
    }),
]);

// "4.2" -> 4. Exposed for the tests and anything that compares versions.
export function majorOf(version) {
    return Number(String(version).split('.')[0]);
}
