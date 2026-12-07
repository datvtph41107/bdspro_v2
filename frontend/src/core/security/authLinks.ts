import { isObject, isBoundedID } from '../http/contract.ts';

const OAUTH = 'bdspro.local.google';
type OAuthIntent = 'login' | 'link';
type OAuthAttempt = {
    intent: OAuthIntent;
    browserToken: string;
    state: string | null;
    startedAt: number;
    staySignedIn?: boolean;
    from?: string;
    expectedSessionId?: string;
};

// Keep mail-link paths independent of internal screen IDs. Consume the
// fragment before interpreting it; ambiguous fields never yield usable proof.
function readEmailProof(path: string, fields: readonly string[]): Record<string, string> | null {
    if (location.pathname !== path) return null;
    const params = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', '/');
    const proof = Object.fromEntries(fields.map(field => [
        field, params.getAll(field).length === 1 ? params.get(field) ?? '' : '',
    ]));
    if (fields.some(field => !proof[field])) proof.token = '';
    return proof;
}

export function readResetLink() {
    const proof = readEmailProof('/auth/password/reset', ['email', 'token']);
    return proof && { email: proof.email, token: proof.token };
}

export function readRegistrationLink() {
    const proof = readEmailProof('/auth/register/verify', ['email', 'token']);
    if (!proof) return null;
    const email = proof.email.trim().toLowerCase();
    return { email, token: email ? proof.token : '' };
}

export function readEmailChangeLink() {
    const proof = readEmailProof('/auth/email/change/verify', ['session', 'email', 'token']);
    return proof && { id: proof.session, email: proof.email, token: proof.token };
}

export function readEmailChangeAuthorization() {
    const proof = readEmailProof('/auth/email/change/authorize', ['session', 'token']);
    return proof && { id: proof.session, token: proof.token };
}

// A rejected callback never carries an authorization code or browser proof.
type OAuthCallback =
    | { error: string; from?: string; intent?: never }
    | { intent: OAuthIntent; code: string; state: string; browserToken: string;
        staySignedIn: boolean; from?: string; expectedSessionId?: string; error?: never };

export function readCallback(): OAuthCallback | null {
    if (location.pathname !== '/auth/google/callback') return null;
    const params = new URLSearchParams(location.search);
    history.replaceState(null, '', '/');
    let stored: unknown;
    try {
        const raw = sessionStorage.getItem(OAUTH);
        sessionStorage.removeItem(OAUTH);
        stored = JSON.parse(raw || 'null');
    } catch {
        // A one-time browser attempt must be consumed before trusting a callback.
        return { error: 'invalid_or_expired_google_state' };
    }
    const from = isObject(stored) && typeof stored.from === 'string' ? stored.from : undefined;
    if (params.has('error')) return { error: 'google_authentication_failed', from };
    const code = params.get('code');
    const state = params.get('state');
    if (!isObject(stored) || typeof stored.state !== 'string' || !stored.state ||
        stored.state !== state || params.getAll('state').length !== 1 ||
        params.getAll('code').length !== 1 || !code ||
        typeof stored.browserToken !== 'string' || !stored.browserToken ||
        (stored.intent !== 'login' && stored.intent !== 'link') ||
        typeof stored.startedAt !== 'number' || !Number.isFinite(stored.startedAt)) {
        return { error: 'invalid_or_expired_google_state', from };
    }
    if (from === 'switch-account' && (!isBoundedID(stored.expectedSessionId) || stored.intent !== 'login')) {
        return { error: 'invalid_or_expired_google_state', from };
    }
    const age = Date.now() - stored.startedAt;
    if (age < 0 || age >= 600_000) return { error: 'invalid_or_expired_google_state', from };
    return {
        intent: stored.intent,
        code,
        state: stored.state,
        browserToken: stored.browserToken,
        staySignedIn: stored.staySignedIn === true,
        from,
        ...(from === 'switch-account' ? {expectedSessionId: stored.expectedSessionId as string} : {}),
    };
}

export function saveOAuthAttempt({ intent, browserToken, state, startedAt, staySignedIn, from, expectedSessionId }: OAuthAttempt) {
    sessionStorage.setItem(OAUTH, JSON.stringify({ intent, browserToken, state, startedAt, staySignedIn, from, expectedSessionId }));
}

// Scrub callback URLs synchronously, before loading application chunks.
export function consumeAuthProofs() {
    return {
        initialResetLink: readResetLink(),
        initialRegistrationLink: readRegistrationLink(),
        initialEmailChangeLink: readEmailChangeLink(),
        initialEmailChangeAuthorization: readEmailChangeAuthorization(),
        initialCallback: readCallback(),
    };
}
