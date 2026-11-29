// The list of cards a second, stronger model confirmed, for
// run-build-cards.js --confirmed. With it, only listed cards are dealt, so a
// rebuild can't bring back a card the recheck rejected, and a new finding
// waits until it has been rechecked and added.
//
// Listed by card id (cardIdFor() in selection.js): the article, the claim and
// the source, which is what the recheck judged. A claim or source that
// changes gets a new id, and has to be checked again.

/**
 * Parses a list file into a Set of card ids. Throws on anything unusable
 * (wrong wiki, no ids, a malformed id) rather than returning a partial set:
 * ignoring the list would deal every rejected card again, and an empty one
 * would empty the app.
 */
export function parseConfirmed(text, { wiki }) {
    const data = JSON.parse(text);
    if (data?.wiki !== wiki) throw new Error(`confirmed list is for ${data?.wiki ?? 'no wiki'}, not ${wiki}`);
    if (!Array.isArray(data.ids) || data.ids.length === 0) throw new Error('confirmed list has no ids');
    const bad = data.ids.find(id => typeof id !== 'string' || !/^[0-9a-f]{12}$/.test(id));
    if (bad !== undefined) throw new Error(`confirmed list has a malformed card id: ${JSON.stringify(bad)}`);
    return new Set(data.ids);
}
