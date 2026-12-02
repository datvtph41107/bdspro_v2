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
  let stored = null;
  try { stored = JSON.parse(sessionStorage.getItem(OAUTH) || 'null'); } catch {}
  sessionStorage.removeItem(OAUTH);
  history.replaceState(null, '', '/');
  if (params.has('error')) return { error: 'Google sign-in was cancelled or rejected. Please try again.', from: stored?.from };
  if (!stored || stored.state !== params.get('state') || !params.get('code') ||
      !['login', 'link'].includes(stored.intent) || Date.now() - stored.startedAt > 600000) {
    return { error: 'Google sign-in timed out or is invalid. Please try again.', from: stored?.from };
  }
  return { intent: stored.intent, code: params.get('code'), state: stored.state, browserToken: stored.browserToken, staySignedIn: stored.staySignedIn === true, from: stored.from };
}

export function saveOAuthAttempt(attempt) {
  sessionStorage.setItem(OAUTH, JSON.stringify(attempt));
}
