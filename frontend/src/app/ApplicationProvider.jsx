import { RouteGroup } from '../config/route.constants.ts';
import React, { useCallback, useMemo, useState } from 'react';
import { clearFeedback, selectBusy } from '../redux/slices/operation.slice.ts';
import { useAppDispatch, useAppSelector, useAppStore } from '../redux/hooks.ts';
import { clearVerificationDraft, resetNavigationDraft } from '../redux/slices/authentication.slice.ts';
import { prepareRoute } from '../routes/routeModules.ts';
import { SessionActionsContext, OperationContext } from './context.js';
import { NavigationContext } from '../routes/navigation.context.ts';
import { createVerification, VerificationContext } from './authentication/verification.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { useOperationFeedback } from './useOperationFeedback.ts';
import { normalizeRouteTarget, visiblePage } from '../routes/location.ts';
import { pages, protectedPages, routePublic, routePrivate } from '../config/routes.config.ts';
import { useRouteNavigation } from '../routes/useRouteNavigation.ts';
import { selectExpired, selectSessionConfirmed } from '../redux/slices/session.slice.ts';
import { records } from '../core/session/sessionStorage.ts';
import { useSessionController } from './useSessionController.js';

const SessionExpiredDialog = React.lazy(() => import('../views/security/components/SessionExpiredDialog/index.js'));

// Mount the deferred dialog only when the session slice publishes an expiry.
// The application composition need not subscribe to dialog state or busy.
function ExpiredSessionNotice() {
  const expired = useAppSelector(selectExpired);
  if (!expired) return null;
  return (
    <RuntimeBoundary>
      <SessionExpiredDialog expired={expired}/>
    </RuntimeBoundary>
  );
}

/** @param {{runtime: import('./bootstrap.ts').AppRuntime, children: import('react').ReactNode}} props */
export default function ApplicationProvider({ runtime, children }) {
  const store = useAppStore();
  const { page, revision, revisionRef, pageRef, teamIdRef, commitRoute, onBack } = useRouteNavigation(next => {
    // A restore may have committed its profile before React renders again.
    // Read the current confirmed selection/profile, not a previous render.
    const state = store.getState();
    const ready = selectSessionConfirmed(state);
    prepareRoute(visiblePage(next, ready));
  });
  const dispatch = useAppDispatch();
  const [verification] = useState(() => createVerification(
    runtime, () => dispatch(clearVerificationDraft()),
  ));
  const clearProof = verification.clear;

  // Ordinary navigation cancels transient proofs. Workspace links do not
  // restart an already selected page unless explicitly requested.
  const navigate = useCallback(/** @param {string} next @param {import('../routes/useRouteNavigation.ts').RouteOptions} [options] */ (next, { teamId = null, replace = false, restart } = {}) => {
    if(next===routePublic.continueAccount.id&&!records().length)next=routePublic.signIn.id;
    const target = normalizeRouteTarget(next, teamId);
    const shouldRestart = restart ?? (replace || pages[target.page]?.layout !== RouteGroup.Workspace);
    if(!shouldRestart && target.page===pageRef.current && target.teamId===teamIdRef.current){
      if(replace)commitRoute(target.page, { teamId: target.teamId, replace });
      return;
    }
    clearProof();
    dispatch(clearFeedback());
    commitRoute(target.page, { teamId: target.teamId, replace, restart: true });
    dispatch(resetNavigationDraft(target.page));
  }, [clearProof, commitRoute, pageRef, teamIdRef, dispatch]);

  const { selectedRef, actions } = useSessionController({
    runtime, page, pageRef, revision, revisionRef, commitRoute, navigate, perform: (action, intent, options) => perform(action, intent, options),
    clearProof,
  });
  const sessionConfirmed = useAppSelector(selectSessionConfirmed);
  const { checkSelected, choose } = actions;

  const { perform } = useOperationFeedback({
    pageRef, revisionRef, selectedRef, checkSelected, navigate,
  });

  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = sessionConfirmed && pages[page]?.layout === RouteGroup.Workspace;
  // Back/forward is an ordinary navigation. Never restore a transient proof.
  onBack.current = (next,id) => {
    const state = store.getState();
    const ready = selectSessionConfirmed(state);
    if (selectBusy(state) || selectExpired(state)) { commitRoute(pageRef.current, { replace: true, teamId: teamIdRef.current }); return; }
    if (next && protectedPages.includes(next)) {
      if (!ready) { commitRoute(routePublic.signIn.id, { replace: true }); return; }
      navigate(next, { teamId: id, replace: true });
      return;
    }
    if (next) {
      if (selectedRef.current && next !== routePublic.forgotPassword.id) {
        choose(null, next, null, { replace: true, restart: true, resetDraft: true });
      } else {
        navigate(next, { replace: true });
      }
    } else {
      if (ready) navigate(routePrivate.account.id);
      else navigate(routePublic.signIn.id);
    }
  };
  const backToAccount = useCallback(() => {
    const state = store.getState();
    const ready = selectSessionConfirmed(state);
    navigate(ready ? routePrivate.account.id : routePublic.signIn.id);
  }, [store, navigate]);
  const navigation = useMemo(() => ({
    revisionRef, pageRef, teamIdRef, navigate, commitRoute, backToAccount,
  }), [revisionRef, pageRef, teamIdRef, navigate, commitRoute, backToAccount]);
  return (
    <NavigationContext.Provider value={navigation}>
      <SessionActionsContext.Provider value={actions}>
        <OperationContext.Provider value={perform}>
          <VerificationContext.Provider value={verification}>
            <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
              <RuntimeBoundary key={signedInWorkspace ? RouteGroup.Workspace : RouteGroup.Auth}>
                {children}
              </RuntimeBoundary>
              <ExpiredSessionNotice/>
            </main>
          </VerificationContext.Provider>
        </OperationContext.Provider>
      </SessionActionsContext.Provider>
    </NavigationContext.Provider>
  );
}
