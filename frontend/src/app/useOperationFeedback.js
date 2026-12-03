import { useAction } from '../hooks/useAction.js';
import { message, requestErrorMessage } from '../core/i18n/index.js';
import { isSessionInvalid, isRequestTimeout, requestErrorCode } from '../core/http/error.js';
import { sameRecord } from '../core/session/session-store.js';
import { serverFieldIssue } from '../core/validation/server-errors.js';

// Feedback policy owns interpretation of transport errors and their UI scope.
// Session invalidation must still reconcile the affected record even if the
// originating route has been replaced.
export function useOperationFeedback({
    pageRef, revisionRef, selectedRef, checkSelected, navigate, cooldown,
    setFailure, setFieldIssue, setNotice,
}) {
  return useAction({
    capture: intent => ({ record: selectedRef.current, page: pageRef.current, epoch: revisionRef.current, intent }),
    onStart: () => { setFailure(''); setFieldIssue(null); setNotice(''); },
    onError: async (err, scope) => {
      const requestSelection = scope?.record;
      const current = () => scope?.epoch === revisionRef.current &&
        (!requestSelection && !selectedRef.current || sameRecord(selectedRef.current, requestSelection));
      if (isSessionInvalid(err) && requestSelection) {
        const status = await checkSelected(requestSelection, scope.page !== 'google-link');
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
          (['login','mfa-login'].includes(scope.page) ||
            scope.intent === 'primary-auth')) {
        navigate('sign-in-timeout', { replace: true });
        return;
      }
      const issue = serverFieldIssue(scope,pageRef.current,code);
      if (issue) { setFieldIssue(issue); return; }
      setFailure(pageRef.current === 'login' && code === 'invalid_credentials'
        ? message('errors.invalid_credentials')
        : requestErrorMessage(err));
    },
  });
}
