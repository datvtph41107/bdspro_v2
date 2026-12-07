import { routePublic, routePrivate } from '../config/routes.config.ts';
import { useAction } from '../hooks/useAction.ts';
import { message, requestErrorMessage } from '../core/i18n/index.js';
import { isSessionInvalid, isRequestTimeout, requestErrorCode } from '../core/http/error.ts';
import { isObject } from '../core/http/contract.ts';
import { sameRecord } from '../core/session/sessionStorage.ts';
import { serverFieldIssue } from '../core/validation/server-errors.js';

import type { SessionRecord } from '../core/session/sessionStorage.ts';
import type { useRouteNavigation } from '../routes/useRouteNavigation.ts';
import { useAppDispatch, useFeedbackActions } from '../redux/hooks.ts';
import { startCooldown } from '../redux/slices/authentication.slice.ts';

type OperationScope = {
    record: SessionRecord | null;
    page: string;
    epoch: number;
    restoreRevision: number;
    intent?: string;
};
type FeedbackOptions = {
    pageRef: { readonly current: string };
    revisionRef: { readonly current: number };
    selectedRef: { readonly current: SessionRecord | null; readonly restoreRevision: number };
    checkSelected: (record: SessionRecord, confirmedUnauthorized: boolean) => Promise<unknown>;
    navigate: ReturnType<typeof useRouteNavigation>['commitRoute'];
};

// Interpret transport errors for the originating operation and account.
// Session invalidation must still reconcile the affected record even if the
// originating route has been replaced.
export function useOperationFeedback({
    pageRef, revisionRef, selectedRef, checkSelected, navigate,
}: FeedbackOptions) {
  const dispatch = useAppDispatch();
  const { setFailure, setFieldIssue, clearFeedback } = useFeedbackActions();
  const isScopeCurrent = (scope: OperationScope | undefined) => !!scope && scope.epoch === revisionRef.current &&
    scope.restoreRevision === selectedRef.restoreRevision && pageRef.current === scope.page &&
    (!scope.record && !selectedRef.current || sameRecord(selectedRef.current, scope.record));
  return useAction({
    capture: (intent?: string): OperationScope => ({ record: selectedRef.current, page: pageRef.current, epoch: revisionRef.current, restoreRevision: selectedRef.restoreRevision, intent }),
    isScopeCurrent,
    onStart: clearFeedback,
    onError: async (err: unknown, scope: OperationScope | undefined) => {
      const requestSelection = scope?.record;
      const current = () => isScopeCurrent(scope);
      if (isSessionInvalid(err) && scope && requestSelection) {
        const status = await checkSelected(requestSelection, scope.page !== routePrivate.googleLink.id);
        if (status && current()) setFailure(message('app.App.the_request_could_not_be'));
        return;
      }
      // A late error from a different account must not mutate this account's UI.
      if (!scope || !current()) return;
      if (isObject(err) && typeof err.retryAfter === 'number' && err.retryAfter > 0) dispatch(startCooldown(err.retryAfter));
      if (!current()) return;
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
