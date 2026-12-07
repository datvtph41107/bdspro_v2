import { routePrivate } from '~/config/routes.config.ts';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { requestErrorMessage } from '../core/i18n/index.js';
import { isSessionInvalid } from '../core/http/error.ts';
import { saveOAuthAttempt } from '../core/security/authLinks.ts';
import { staleOperation } from './useAction.ts';
import { captureVerificationRequest } from './verification-request.js';

function callbackBody(proof, password) {
  return {
    code: proof.code, state: proof.state, browserToken: proof.browserToken,
    ...(password === undefined ? {} : { password }),
  };
}

// Own the one-time Google callback and redirect lifecycle. The coordinator
// owns session acceptance and reconciliation after a successful mutation.
export function useGoogleConnection({
  initialCallback, pageRef, routeRevision, revisionRef, selectedRef, restoreRevision, staySignedIn, perform,
  onPrimaryLogin, onConnectionChanged, onLinkFinished, onFailure,
}) {
  const callback = useRef(initialCallback);
  const revision = useRef(0);
  useLayoutEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    callback.current = null;
  }

  function capture() {
    return captureVerificationRequest({revision,revisionRef,pageRef,selectedRef, routeRevision, restoreRevision });
  }

  useEffect(() => {
    const proof = callback.current;
    if (proof?.intent !== 'login') return;
    // Consume before awaiting a module or HTTP response.
    callback.current = null;
    const scope = capture();
    if (proof.from === routePrivate.switchAccount.id && (scope.page !== routePrivate.switchAccount.id || scope.record?.id !== proof.expectedSessionId)) {
      onFailure(requestErrorMessage(new Error('invalid_or_expired_google_state')));
      return;
    }
    void perform(async () => {
      try {
        const { authService } = await import('../services/authService.ts');
        if (!scope.current() || (scope.record && scope.page !== routePrivate.switchAccount.id)) return staleOperation;
        const result = await authService.googleComplete(callbackBody(proof));
        return onPrimaryLogin(result, proof.browserToken, scope.current);
      } catch (error) {
        if (scope.current()) throw error;
        return staleOperation;
      }
    }, 'primary-auth', { isCurrent: scope.current });
  }, []);

  async function start(intent) {
    const scope = capture();
    if (intent === 'link' && !scope.record) throw new Error('invalid_session');
    if (intent === 'login' && scope.record && scope.page !== routePrivate.switchAccount.id) return staleOperation;
    const remembered = intent === 'login' && staySignedIn;
    try {
      const { authService } = await import('../services/authService.ts');
      if (!scope.current()) return staleOperation;
      const result = await authService.googleStart(
        intent, intent === 'link' ? scope.record.id : undefined, remembered,
      );
      if (!scope.current()) return staleOperation;
      const url = new URL(result.authorizationUrl);
      saveOAuthAttempt({
        intent, browserToken: result.browserToken, state: url.searchParams.get('state'),
        startedAt: Date.now(), staySignedIn: remembered, from: scope.page,
        ...(scope.page===routePrivate.switchAccount.id ? {expectedSessionId:scope.record.id} : {}),
      });
      location.assign(url.href);
    } catch (error) {
      if (scope.current()) throw error;
      return staleOperation;
    }
  }

  function change(password, stepUp) {
    const { page, record, current } = capture();
    const proof = callback.current;
    return perform(async () => {
      try {
        const { submitGoogleLink, submitGoogleUnlink } = await import('../app/actions/securityActions.ts');
        if (!current()) return staleOperation;
        if (page === routePrivate.googleLink.id) {
          if (proof?.intent !== 'link' || !record) throw new Error('invalid_google_link_session');
          if (callback.current !== proof) return staleOperation;
          // An attempted completion is never replayed by a stale screen.
          const body = stepUp.body();
          callback.current = null;
          await submitGoogleLink(record, callbackBody(proof, password), body);
          await onConnectionChanged(record, 'google_linked', current);
        } else if (page === routePrivate.googleUnlink.id) {
          if (!await submitGoogleUnlink(record, password, stepUp.body(), current)) return staleOperation;
          await onConnectionChanged(record, 'google_unlinked', current);
        }
      } catch (error) {
        if (!current() && !isSessionInvalid(error)) return staleOperation;
        // Link completion intentionally returns to account even on failure.
        // Transfer feedback before that transition; invalid sessions still
        // go through the session reconciliation policy.
        if (page === routePrivate.googleLink.id && current() && !isSessionInvalid(error)) {
          onFailure(requestErrorMessage(error));
        }
        throw error;
      } finally {
        if (page === routePrivate.googleLink.id) {
          if (callback.current === proof) callback.current = null;
          if (current()) onLinkFinished();
        } else if (current()) stepUp?.clearCode();
      }
    }, undefined, { isCurrent: current });
  }

  return { clear, start, change };
}
