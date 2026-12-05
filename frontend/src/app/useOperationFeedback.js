import { routePublic, routePrivate } from '../config/routes.config.js';
import { useAction } from '../hooks/useAction.js';
import { message, requestErrorMessage } from '../core/i18n/index.js';
import { isSessionInvalid, isRequestTimeout, requestErrorCode } from '../core/http/error.ts';
import { isObject } from '../core/http/contract.ts';
import { sameRecord } from '../core/session/sessionStorage.ts';
import { serverFieldIssue } from '../core/validation/server-errors.js';

/** @typedef {{record: import('../core/session/sessionStorage.ts').SessionRecord | null, page: string, epoch: number, intent?: string}} OperationScope */
/** @typedef {{pageRef: {readonly current: string}, revisionRef: {readonly current: number}, selectedRef: {readonly current: import('../core/session/sessionStorage.ts').SessionRecord | null}, checkSelected: (record: import('../core/session/sessionStorage.ts').SessionRecord, confirmedUnauthorized: boolean) => Promise<unknown>, navigate: ReturnType<typeof import('../routes/useRouteNavigation.js').useRouteNavigation>['commitRoute'], cooldown: ReturnType<typeof import('../redux/hooks.ts').useClock>['cooldown'], feedback: ReturnType<typeof import('../redux/hooks.ts').useFeedbackActions>}} FeedbackOptions */

// Interpret transport errors for the originating operation and account.
// Session invalidation must still reconcile the affected record even if the
// originating route has been replaced.
/** @param {FeedbackOptions} options */
export function useOperationFeedback({
    pageRef, revisionRef, selectedRef, checkSelected, navigate, cooldown, feedback,
}) {
  const { setFailure, setFieldIssue, clearFeedback } = feedback;
  /** @param {OperationScope | undefined} scope */
  const isScopeCurrent = scope => scope?.epoch === revisionRef.current &&
    (!scope.record && !selectedRef.current || sameRecord(selectedRef.current, scope.record));
  return useAction({
    capture: intent => ({ record: selectedRef.current, page: pageRef.current, epoch: revisionRef.current, intent }),
    isScopeCurrent,
    onStart: clearFeedback,
    onError: async (err, scope) => {
      const requestSelection = scope?.record;
      const current = () => isScopeCurrent(scope);
      if (isSessionInvalid(err) && requestSelection) {
        const status = await checkSelected(requestSelection, scope.page !== routePrivate.googleLink.id);
        if (status && current()) setFailure(message('app.App.the_request_could_not_be'));
        return;
      }
      // A late error from a different account must not mutate this account's UI.
      if (!scope || !current()) return;
      if (isObject(err) && typeof err.retryAfter === 'number' && err.retryAfter > 0) cooldown(err.retryAfter);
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

}
