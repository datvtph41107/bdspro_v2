import { useEffect, useRef } from 'react';
import { saveOAuthAttempt } from '../core/security/auth-links.js';
import { sameRecord } from '../core/session/session-store.js';

function callbackBody(proof, password) {
  return {
    code: proof.code, state: proof.state, browserToken: proof.browserToken,
    ...(password === undefined ? {} : { password }),
  };
}

// Own the one-time Google callback and redirect lifecycle. The coordinator
// owns session acceptance and reconciliation after a successful mutation.
export function useGoogleConnection({
  initialCallback, pageRef, selectedRef, staySignedIn, perform,
  onPrimaryLogin, onConnectionChanged, onLinkFinished,
}) {
  const callback = useRef(initialCallback);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    callback.current = null;
  }

  function capture() {
    const version = revision.current;
    const page = pageRef.current;
    const record = selectedRef.current;
    return {
      page, record,
      current: () => revision.current === version && pageRef.current === page &&
        (record ? sameRecord(selectedRef.current, record) : !selectedRef.current),
    };
  }

  useEffect(() => {
    const proof = callback.current;
    if (proof?.intent !== 'login') return;
    // Consume before awaiting a module or HTTP response.
    callback.current = null;
    const scope = capture();
    void perform(async () => {
      try {
        const { authService } = await import('../services/authService.js');
        if (!scope.current() || scope.record) return;
        const result = await authService.googleComplete(callbackBody(proof));
        return onPrimaryLogin(result, proof.browserToken, scope.current);
      } catch (error) {
        if (scope.current()) throw error;
      }
    }, 'primary-auth');
  }, []);

  async function start(intent) {
    const scope = capture();
    if (intent === 'link' && !scope.record) throw new Error('invalid_session');
    const remembered = intent === 'login' && staySignedIn;
    try {
      const { authService } = await import('../services/authService.js');
      if (!scope.current()) return;
      const result = await authService.googleStart(
        intent, intent === 'link' ? scope.record.id : undefined, remembered,
      );
      if (!scope.current()) return;
      const url = new URL(result.authorizationUrl);
      saveOAuthAttempt({
        intent, browserToken: result.browserToken, state: url.searchParams.get('state'),
        startedAt: Date.now(), staySignedIn: remembered, from: scope.page,
      });
      location.assign(url.href);
    } catch (error) {
      if (scope.current()) throw error;
    }
  }

  function change(password, stepUp) {
    return perform(async () => {
      const scope = capture();
      const { page, record, current } = scope;
      const proof = callback.current;
      try {
        const { submitGoogleLink, submitGoogleUnlink } = await import('../app/actions/security-actions.js');
        if (!current()) return;
        if (page === 'google-link') {
          if (proof?.intent !== 'link' || !record) throw new Error('invalid_google_link_session');
          // An attempted completion is never replayed by a stale screen.
          const body = stepUp.body();
          callback.current = null;
          await submitGoogleLink(record, callbackBody(proof, password), body);
          await onConnectionChanged(record, 'google_linked', current);
        } else if (page === 'unlink-google') {
          if (await submitGoogleUnlink(record, password, stepUp.body(), current)) {
            await onConnectionChanged(record, 'google_unlinked', current);
          }
        }
      } finally {
        if (page === 'google-link') {
          if (callback.current === proof) callback.current = null;
          if (current()) onLinkFinished();
        } else if (current()) stepUp?.clearCode();
      }
    });
  }

  return { clear, start, change };
}
