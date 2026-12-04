const OAUTH = 'bdspro.local.google';

// Keep the external mail-link paths independent of internal screen IDs.
// Consume the fragment before interpreting its contents. Ambiguous or missing
// required parameters retain the matching error screen but never a usable token.
function readEmailProof(path, fields) {
  if (location.pathname !== path) return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  const proof = Object.fromEntries(fields.map(field => [
    field, params.getAll(field).length === 1 ? params.get(field) : '',
  ]));
  if (fields.some(field => !proof[field])) proof.token = '';
  return proof;
}

export function readResetLink() {
  return readEmailProof('/auth/password/reset', ['email', 'token']);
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

export function readCallback() {
  if (location.pathname !== '/auth/google/callback') return null;
  const params = new URLSearchParams(location.search);
  history.replaceState(null, '', '/');
  let stored = null;
  try {
    const raw = sessionStorage.getItem(OAUTH);
    sessionStorage.removeItem(OAUTH);
    stored = JSON.parse(raw || 'null');
  } catch {
    // No callback can be trusted if the one-time browser attempt cannot be consumed.
    return { error: 'invalid_or_expired_google_state' };
  }
  if (params.has('error')) return { error: 'google_authentication_failed', from: stored?.from };
  const age=Date.now()-stored?.startedAt;
  if (!stored || typeof stored.state!=='string' || !stored.state || stored.state !== params.get('state') ||
      params.getAll('state').length!==1 || params.getAll('code').length!==1 || !params.get('code') ||
      typeof stored.browserToken!=='string' || !stored.browserToken ||
      !['login', 'link'].includes(stored.intent) ||
      !Number.isFinite(stored.startedAt) || age<0 || age>=600000) {
    return { error: 'invalid_or_expired_google_state', from: stored?.from };
  }
  return { intent: stored.intent, code: params.get('code'), state: stored.state, browserToken: stored.browserToken, staySignedIn: stored.staySignedIn === true, from: stored.from };
}

export function saveOAuthAttempt({ intent, browserToken, state, startedAt, staySignedIn, from }) {
  sessionStorage.setItem(OAUTH, JSON.stringify({ intent, browserToken, state, startedAt, staySignedIn, from }));
}

// Consume and scrub callback URLs synchronously, before loading application chunks.
export function consumeAuthProofs() {
  return {
    initialResetLink: readResetLink(),
    initialRegistrationLink: readRegistrationLink(),
    initialEmailChangeLink: readEmailChangeLink(),
    initialEmailChangeAuthorization: readEmailChangeAuthorization(),
    initialCallback: readCallback(),
  };
}
