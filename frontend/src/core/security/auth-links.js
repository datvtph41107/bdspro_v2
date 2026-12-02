const OAUTH = 'bdspro.local.google';

export function readResetLink() {
  if (location.pathname !== '/auth/password/reset') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { email: params.get('email') || '', token: params.get('token') || '' };
}


export function readRegistrationLink() {
  if (location.pathname !== '/auth/register/verify') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { email: (params.get('email') || '').trim().toLowerCase(), token: params.get('token') || '' };
}

export function readEmailChangeLink() {
  if (location.pathname !== '/auth/email/change/verify') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { id: params.get('session') || '', email: params.get('email') || '', token: params.get('token') || '' };
}

export function readEmailChangeAuthorization() {
  if (location.pathname !== '/auth/email/change/authorize') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { id: params.get('session') || '', token: params.get('token') || '' };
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

export function saveOAuthAttempt(attempt) {
  sessionStorage.setItem(OAUTH, JSON.stringify(attempt));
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
