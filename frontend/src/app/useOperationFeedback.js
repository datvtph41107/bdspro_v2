import { routePublic, routePrivate } from '../config/routes.config.js';
import { useCallback, useMemo, useState } from 'react';
import { useAction } from '../hooks/useAction.js';
import { message, errorMessage, requestErrorMessage } from '../core/i18n/index.js';
import { isSessionInvalid, isRequestTimeout, requestErrorCode } from '../core/http/error.js';
import { sameRecord } from '../core/session/session-store.js';
import { emptyServerErrors, serverFieldIssue } from '../core/validation/server-errors.js';

// State is allocated before session orchestration because restore and
// reconciliation also write notices/failures. No second feedback store.
export function useFeedbackState(runtime) {
  const [notice, setNotice] = useState(() => {
    if (runtime.initialCallback?.error) return errorMessage(runtime.initialCallback.error);
    if (runtime.initialCallback?.intent === 'link' && !runtime.initialRecord) return message('app.App.linkingSessionMissing');
    return runtime.legacyDiscarded ? message('app.App.storageUpgraded') : '';
  });
  const [failure, setFailure] = useState('');
  const [fieldIssue, setFieldIssue] = useState(null);

  const clearFieldError = useCallback(field => {
    setFieldIssue(previous => previous?.field === field ? null : previous);
  }, []);
  const clearFeedback = useCallback(() => {
    setFailure('');
    setFieldIssue(null);
    setNotice('');
  }, []);

  return { notice, failure, fieldIssue, setNotice, setFailure, setFieldIssue, clearFieldError, clearFeedback };
}

// Feedback policy owns interpretation of transport errors and their UI scope.
// Session invalidation must still reconcile the affected record even if the
// originating route has been replaced.
export function useOperationFeedback({
    page, revision, selection, connection, expired,
    pageRef, revisionRef, selectedRef, checkSelected, navigate, cooldown, state,
}) {
  const { notice, failure, fieldIssue, setFailure, setFieldIssue, setNotice, clearFieldError, clearFeedback } = state;
  const { busy, inFlight, perform } = useAction({
    capture: intent => ({ record: selectedRef.current, page: pageRef.current, epoch: revisionRef.current, intent }),
    onStart: clearFeedback,
    onError: async (err, scope) => {
      const requestSelection = scope?.record;
      const current = () => scope?.epoch === revisionRef.current &&
        (!requestSelection && !selectedRef.current || sameRecord(selectedRef.current, requestSelection));
      if (isSessionInvalid(err) && requestSelection) {
        const status = await checkSelected(requestSelection, scope.page !== routePrivate.googleLink.id);
        if (status && current()) setFailure(message('app.App.the_request_could_not_be'));
        return;
      }
      // A late error from a different account must not mutate this account's UI.
      if (!current()) return;
      if (err.retryAfter) cooldown(err.retryAfter);
      const code = requestErrorCode(err);
      // Only primary authentication gets a restart screen. Timeouts in
      // recovery, registration and workspace retain the originating form.
      if (!requestSelection && isRequestTimeout(err) && pageRef.current === scope.page &&
          ([routePublic.signIn.id,routePublic.mfaLogin.id].includes(scope.page) ||
            scope.intent === 'primary-auth')) {
        navigate(routePublic.signInTimeout.id, { replace: true });
        return;
      }
      const issue = serverFieldIssue(scope,pageRef.current,code);
      if (issue) { setFieldIssue(issue); return; }
      setFailure(pageRef.current === routePublic.signIn.id && code === 'invalid_credentials'
        ? message('errors.invalid_credentials')
        : requestErrorMessage(err));
    },
  });

  const visibleFieldIssue = fieldIssue && fieldIssue.scope.page === page &&
    fieldIssue.scope.epoch === revision &&
    (fieldIssue.scope.record ? sameRecord(selection, fieldIssue.scope.record) : !selection)
    ? fieldIssue : null;
  const serverErrors = useMemo(() => visibleFieldIssue
    ? { [visibleFieldIssue.field]: visibleFieldIssue.code } : emptyServerErrors,
    [visibleFieldIssue]);
  const feedback = useMemo(() => ({
    failure, notice, connection, expired, setFailure, setNotice, serverErrors, clearFieldError,
  }), [failure, notice, connection, expired, setFailure, setNotice, serverErrors, clearFieldError]);
  const operation = useMemo(() => ({ busy, perform }), [busy, perform]);

  return { operation, feedback, inFlight };
}
