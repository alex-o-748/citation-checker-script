// Who may see what. Three levels:
//
//   owner    OWNER_KEY: the whole app, plus adding cards to the shared deck
//   invited  one of INVITE_KEYS: the whole app
//   visitor  no key: only the shared deck, the cards the owner vetted
//
// With no key configured at all the app is open, as it was before keys
// existed: every request is 'open', which sees everything and vets nothing.
//
// A key reaches the server once, as ?key=… on any page; the server puts it
// in a cookie and redirects to the same address without it, so the key is
// never left in an address bar to be copied into a shared link. The cookie
// holds the key itself, checked against the current keys on every request,
// so removing a key from INVITE_KEYS locks its holders out at once.

import { createHash, timingSafeEqual } from 'node:crypto';

export const ACCESS_LEVELS = Object.freeze(['open', 'owner', 'invited', 'visitor']);
export const COOKIE = 'fh_key';
// Browsers cap a cookie's life at 400 days.
const COOKIE_MAX_AGE = 400 * 24 * 3600;

const digest = s => createHash('sha256').update(String(s)).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

/** Splits INVITE_KEYS ("a, b,c") into keys, dropping empty ones. */
export function parseKeys(value) {
    return String(value || '').split(',').map(k => k.trim()).filter(Boolean);
}

export function readCookie(header, name = COOKIE) {
    for (const part of String(header || '').split(';')) {
        const eq = part.indexOf('=');
        if (eq < 0) continue;
        if (part.slice(0, eq).trim() !== name) continue;
        try { return decodeURIComponent(part.slice(eq + 1).trim()); } catch { return null; }
    }
    return null;
}

export function createAccess({ ownerKey = null, inviteKeys = [] } = {}) {
    const invites = inviteKeys.filter(Boolean);
    const gated = Boolean(ownerKey) || invites.length > 0;

    /** The level a key gives, or null if it gives none. */
    function levelOf(key) {
        if (!key) return null;
        if (ownerKey && same(key, ownerKey)) return 'owner';
        // Compare against every key, so the time taken doesn't say which matched.
        let match = false;
        for (const k of invites) match = same(key, k) || match;
        return match ? 'invited' : null;
    }

    return {
        gated,
        levelOf,
        /** The level of a request, from its cookie. */
        of(req) {
            if (!gated) return 'open';
            return levelOf(readCookie(req.headers.cookie)) || 'visitor';
        },
        /** A Set-Cookie value storing `key`, or clearing it when `key` is empty. */
        cookie(key, { secure = false } = {}) {
            const attrs = ['Path=/', 'HttpOnly', 'SameSite=Lax', ...(secure ? ['Secure'] : [])];
            if (!key) return [`${COOKIE}=`, 'Max-Age=0', ...attrs].join('; ');
            return [`${COOKIE}=${encodeURIComponent(key)}`, `Max-Age=${COOKIE_MAX_AGE}`, ...attrs].join('; ');
        },
    };
}

/** Whether a level sees every card, rather than only the shared deck. */
export const seesAll = level => level !== 'visitor';
