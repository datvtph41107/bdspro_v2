import { RouteAccess, RouteGroup } from '../config/route.constants.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { bindActionCreators } from '@reduxjs/toolkit';
import { selectBusy } from '../redux/slices/operation.slice.ts';
import { selectNavigation } from '../redux/slices/navigation.slice.ts';
import { useAppDispatch, useAppSelector, useAppStore, useFeedbackActions } from '../redux/hooks.ts';
import { clearVerificationDraft, resetNavigationDraft, setEmail, setStaySignedIn, startCooldown } from '../redux/slices/authentication.slice.ts';
import { prepareRoute } from '../routes/load.js';
import { SessionActionsContext, OperationContext } from './context.js';
import { NavigationContext } from '../routes/context.js';
import { createVerification, VerificationContext } from './authentication/verification.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { useOperationFeedback } from './useOperationFeedback.ts';
import { pages, protectedPages } from '../routes/pages.js';
import { routePublic, routePrivate } from '../config/routes.config.js';
import { useRouteNavigation } from '../routes/useRouteNavigation.ts';
import { selectExpired, selectSessionConfirmed, selectSessionCandidates } from '../redux/slices/session.slice.ts';
import { records } from '../core/session/sessionStorage.ts';
import { useSessionController } from './useSessionController.js';

const SessionExpiredDialog = React.lazy(() => import('../views/security/components/SessionExpiredDialog/index.js'));

/** @param {{runtime: import('./bootstrap.ts').AppRuntime, children: import('react').ReactNode}} props */
export default function ApplicationProvider({ runtime, children }) {
  const store = useAppStore();
  const { page, teamId, revision, revisionRef, pageRef, teamIdRef, commitRoute, onBack } = useRouteNavigation(next => {
    // A restore may have committed its profile before React renders again.
    // Read the current confirmed selection/profile, not a previous render.
    const state = store.getState();
    const ready = selectSessionConfirmed(state);
    prepareRoute(pages[next]?.access === RouteAccess.Session && !ready ? routePublic.loading.id : next);
  });
  const dispatch = useAppDispatch();
  const authenticationActions = useMemo(() => bindActionCreators({
    setEmail, setStaySignedIn, cooldown: startCooldown,
  }, dispatch), [dispatch]);
  const { setEmail: updateEmail, setStaySignedIn: updateStaySignedIn, cooldown } = authenticationActions;
  const [verification] = useState(() => createVerification(
    runtime, () => dispatch(clearVerificationDraft()),
  ));
  const clearProof = verification.clear;
  const feedbackState = useFeedbackActions();
  const { setNotice, setFailure, clearFeedback } = feedbackState;

  // Ordinary navigation cancels transient proofs. Workspace links do not
  // restart an already selected page unless explicitly requested.
  const navigate = useCallback(/** @param {string} next @param {import('../routes/useRouteNavigation.ts').RouteOptions} [options] */ (next, { teamId = null, replace = false, restart = replace || pages[next]?.layout !== RouteGroup.Workspace } = {}) => {
    if(next===routePublic.continueAccount.id&&!records().length)next=routePublic.signIn.id;
    if(!restart && next===pageRef.current && teamId===teamIdRef.current){
      if(replace)commitRoute(next, { teamId, replace });
      return;
    }
    clearProof();
    clearFeedback();
    commitRoute(next, { teamId, replace, restart: true });
    dispatch(resetNavigationDraft(next));
  }, [clearProof, clearFeedback, commitRoute, pageRef, teamIdRef, dispatch]);

  const { identity, candidates, actions, expired, setExpired } = useSessionController({
    runtime, page, pageRef, revision, revisionRef, commitRoute, navigate, perform: (action, intent, options) => perform(action, intent, options),
    clearProof,
    setEmail: updateEmail, setStaySignedIn: updateStaySignedIn, setNotice, setFailure,
  });
  const { selectedRef } = identity;
  const sessionConfirmed = useAppSelector(selectSessionConfirmed);
  const { available, verifiedCandidates, candidateUnavailable, candidatesPending } = candidates;
  const { checkSelected, choose } = actions;

  const { perform, isBusy } = useOperationFeedback({
    pageRef, revisionRef, selectedRef, checkSelected, navigate, cooldown,
    feedback: feedbackState,
  });
  const busy = useAppSelector(selectBusy);

  // A remembered address is not a resumable session. Do not render an empty chooser.
  useEffect(() => {
    // A candidate refresh or route change can commit before a scheduled
    // React effect executes. Redirect only from the current store snapshot.
    const state = store.getState();
    const current = selectNavigation(state);
    if (current.page !== routePublic.continueAccount.id || selectBusy(state)) return;
    const { available, verifiedCandidates, candidatesPending, candidateUnavailable } =
      selectSessionCandidates(state);
    if (!available.length || (!verifiedCandidates.length && !candidatesPending && !candidateUnavailable)) {
      commitRoute(routePublic.signIn.id, { replace: true });
    }
  }, [store, commitRoute, page, busy, available.length, verifiedCandidates.length, candidatesPending, candidateUnavailable]);

  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = sessionConfirmed && pages[page]?.layout === RouteGroup.Workspace;
  // Back/forward is an ordinary navigation. Never restore a transient proof.
  onBack.current = (next,id) => {
    const state = store.getState();
    const ready = selectSessionConfirmed(state);
    if (isBusy() || selectExpired(state)) { commitRoute(pageRef.current, { replace: true, teamId: teamIdRef.current }); return; }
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
  const sessionPending = pages[page]?.access === RouteAccess.Session && !sessionConfirmed;
  const viewPage = sessionPending ? routePublic.loading.id : page;
  const displayPage = viewPage;
  const navigation = useMemo(() => ({ page, teamId, revision, revisionRef, pageRef, teamIdRef, navigate, commitRoute, backToAccount, viewPage, displayPage }),
    [page, teamId, revision, revisionRef, pageRef, teamIdRef, navigate, commitRoute, backToAccount, viewPage, displayPage]);
  return (
    <NavigationContext.Provider value={navigation}>
      <SessionActionsContext.Provider value={actions}>
        <OperationContext.Provider value={perform}>
          <VerificationContext.Provider value={verification}>
            <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
              <RuntimeBoundary key={signedInWorkspace ? RouteGroup.Workspace : RouteGroup.Auth}>
                {children}
              </RuntimeBoundary>
              {expired && (
                <RuntimeBoundary>
                  <SessionExpiredDialog busy={busy} expired={expired}
                    signOut={() => { setExpired(null); navigate(routePublic.continueAccount.id); }}
                    signIn={() => { updateEmail(expired.reason === 'email_changed' ? '' : expired.user.email); setExpired(null); navigate(routePublic.signIn.id); }}
                  />
                </RuntimeBoundary>
              )}
            </main>
          </VerificationContext.Provider>
        </OperationContext.Provider>
      </SessionActionsContext.Provider>
    </NavigationContext.Provider>
  );
}
