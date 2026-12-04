import { RouteAccess, RouteGroup } from '../config/route.constants.js';
import React, { useCallback, useEffect, useMemo } from 'react';
import { prepareRoute } from '../routes/load.js';
import { NavigationContext, SessionContext, SessionCandidatesContext, SessionActionsContext, OperationContext, FeedbackContext, AuthContext, AccountContext, ClockContext, FlowContext } from './context.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { useFeedbackState, useOperationFeedback } from './useOperationFeedback.js';
import { useFlowController } from './useFlowController.js';
import { pages, canRenderWorkspace, protectedPages } from '../routes/pages.js';
import { routePublic, routePrivate } from '../config/routes.config.js';
import { useNavigation } from '../routes/useNavigation.js';
import { records, sameRecord } from '../core/session/session-store.js';
import { useSessionController } from './useSessionController.js';

const SessionExpiredDialog = React.lazy(() => import('../views/security/components/SessionExpiredDialog/index.js'));

export default function ApplicationProvider({ runtime, children }) {
  const { initialPage } = runtime;
  const { page, teamId, revision, revisionRef, pageRef, teamIdRef, commitRoute, onBack } = useNavigation(initialPage, next => {
    // A committed workspace navigation may preload code only after restore.
    const ready = user && sameRecord(selection, selectedRef.current);
    prepareRoute(pages[next]?.access === RouteAccess.Session && !ready ? routePublic.loading.id : next);
  });
  const { auth, account, clock, flow, resetNavigationDraft } = useFlowController(runtime, commitRoute);
  const { setEmail, setStaySignedIn } = auth;
  const { clearProof } = flow;
  const { cooldown } = clock;
  const feedbackState = useFeedbackState(runtime);
  const { setNotice, setFailure, clearFeedback } = feedbackState;

  // Ordinary navigation cancels transient proofs. Workspace links do not
  // restart an already selected page unless explicitly requested.
  const navigate = useCallback((next, { teamId = null, replace = false, restart = replace || pages[next]?.layout !== RouteGroup.Workspace } = {}) => {
    if(next===routePublic.continueAccount.id&&!records().length)next=routePublic.signIn.id;
    if(!restart && next===pageRef.current && teamId===teamIdRef.current){
      if(replace)commitRoute(next, { teamId, replace });
      return;
    }
    clearProof();
    clearFeedback();
    commitRoute(next, { teamId, replace, restart: true });
    resetNavigationDraft(next);
  }, [clearProof, clearFeedback, commitRoute, pageRef, teamIdRef, resetNavigationDraft]);

  const { identity, candidates, actions, connection, expired, setExpired } = useSessionController({
    runtime, page, pageRef, revision, revisionRef, commitRoute, navigate, perform: (action, intent, options) => perform(action, intent, options),
    clearProof,
    setEmail, setStaySignedIn, setNotice, setFailure,
  });
  const { selection, selectedRef, user, session } = identity;
  const { available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting } = candidates;
  const { checkSelected, choose } = actions;

  const { operation, feedback, inFlight } = useOperationFeedback({
    page, revision, selection, connection, expired,
    pageRef, revisionRef, selectedRef, checkSelected, navigate, cooldown,
    state: feedbackState,
  });
  const { busy, perform } = operation;

  // A remembered address is not a resumable session. Do not render an empty chooser.
  useEffect(()=>{
    if(page===routePublic.continueAccount.id&&!busy&&(!available.length||(!verifiedCandidates.length&&!candidatesPending&&!candidateUnavailable)))commitRoute(routePublic.signIn.id,{ replace: true });
  },[page,busy,available.length,verifiedCandidates.length,candidatesPending,candidateUnavailable]);

  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = canRenderWorkspace(page, selection, user);
  // Back/forward is an ordinary navigation. Never restore a transient proof.
  onBack.current = (next,id) => {
    if (inFlight.current || expired) { commitRoute(pageRef.current, { replace: true, teamId: teamIdRef.current }); return; }
    if (next && protectedPages.includes(next)) {
      if (!selectedRef.current || !user) { commitRoute(routePublic.signIn.id, { replace: true }); return; }
      navigate(next, { teamId: id, replace: true });
      return;
    }
    if (next) {
      if (selectedRef.current && next !== routePublic.forgotPassword.id) choose(null, next);
      navigate(next, { replace: true });
    } else {
      if (selectedRef.current && user) navigate(routePrivate.account.id);
      else navigate(routePublic.signIn.id);
    }
  };
  const backToAccount = useCallback(() => navigate(session && user ? routePrivate.account.id : routePublic.signIn.id), [navigate, session, user]);
  const sessionPending = pages[page]?.access === RouteAccess.Session && !(selection && user);
  const viewPage = sessionPending ? routePublic.loading.id : page;
  const displayPage = chooserWaiting || sessionPending ? routePublic.loading.id : page;
  const navigation = useMemo(() => ({ page, teamId, revision, revisionRef, pageRef, teamIdRef, navigate, backToAccount, viewPage, displayPage }),
    [page, teamId, revision, revisionRef, pageRef, teamIdRef, navigate, backToAccount, viewPage, displayPage]);
  return (
    <NavigationContext.Provider value={navigation}>
      <SessionContext.Provider value={identity}>
        <SessionCandidatesContext.Provider value={candidates}>
          <SessionActionsContext.Provider value={actions}>
            <OperationContext.Provider value={operation}>
              <FeedbackContext.Provider value={feedback}>
                <AuthContext.Provider value={auth}>
                  <AccountContext.Provider value={account}>
                    <ClockContext.Provider value={clock}>
                      <FlowContext.Provider value={flow}>
                        <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
                          <RuntimeBoundary key={signedInWorkspace ? RouteGroup.Workspace : RouteGroup.Auth}>
                            {children}
                          </RuntimeBoundary>
                          {expired && (
                            <RuntimeBoundary>
                              <SessionExpiredDialog busy={busy} expired={expired}
                                signOut={() => { setExpired(null); navigate(routePublic.continueAccount.id); }}
                                signIn={() => { setEmail(expired.reason === 'email_changed' ? '' : expired.user.email); setExpired(null); navigate(routePublic.signIn.id); }}
                              />
                            </RuntimeBoundary>
                          )}
                        </main>
                      </FlowContext.Provider>
                    </ClockContext.Provider>
                  </AccountContext.Provider>
                </AuthContext.Provider>
              </FeedbackContext.Provider>
            </OperationContext.Provider>
          </SessionActionsContext.Provider>
        </SessionCandidatesContext.Provider>
      </SessionContext.Provider>
    </NavigationContext.Provider>
  );
}
