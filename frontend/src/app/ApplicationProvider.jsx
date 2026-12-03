import { message, errorMessage } from '../core/i18n/index.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { prepareRoute, SessionExpiredDialog as expiredFeature } from '../routes/load.js';
import AppRoutes from '../routes/index.jsx';
import { NavigationContext, SessionContext, SessionCandidatesContext, SessionActionsContext, OperationContext, FeedbackContext, AuthContext, AccountContext, ClockContext, FlowContext } from './context.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { useOperationFeedback } from './useOperationFeedback.js';
import { useCooldown } from '../hooks/useCountdown.js';
import { pages, canRenderWorkspace, protectedPages } from '../routes/pages.js';
import { useNavigation } from '../routes/useNavigation.js';
import { records, sameRecord } from '../core/session/session-store.js';
import { useSessionController } from './useSessionController.js';
import { emptyServerErrors } from '../core/validation/server-errors.js';

const SessionExpiredDialog = expiredFeature.Component;

export default function ApplicationProvider({ runtime }) {
  const { initialResetLink, initialRegistrationLink, initialCallback, initialRecord, legacyDiscarded, initialPage } = runtime;
  const { page, teamId, revision, revisionRef, pageRef, teamIdRef, commitRoute, onBack } = useNavigation(initialPage, next => {
    // A committed workspace navigation may preload code only after restore.
    const ready = user && sameRecord(selection, selectedRef.current);
    prepareRoute(pages[next]?.access === 'session' && !ready ? 'loading' : next);
  });
  const [email, setEmail] = useState(initialRegistrationLink?.email || initialResetLink?.email || '');
  const [staySignedIn, setStaySignedIn] = useState(initialCallback?.from === 'register');
  const [fieldIssue, setFieldIssue] = useState(null);
  const clearFieldError = useCallback(field => {
    setFieldIssue(previous => previous?.field === field ? null : previous);
  }, []);
  const [notice, setNotice] = useState(initialCallback?.error ? errorMessage(initialCallback.error) : initialCallback?.intent === 'link' && !initialRecord ? message('app.App.linkingSessionMissing') : legacyDiscarded ? message('app.App.storageUpgraded') : '');
  const [failure, setFailure] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const flowControl = useRef({ cancel: { current: null }, startup: { current: runtime } }).current;
  const clock = useCooldown();
  const { cooldown, clearCountdown } = clock;
  const clearProof = useCallback(() => {
    flowControl.cancel.current?.();
    flowControl.startup.current = {};
    setNewEmail('');
    clearCountdown();
  }, [flowControl, clearCountdown]);
  // Ordinary navigation cancels transient proofs. Workspace links do not
  // restart an already selected page unless explicitly requested.
  const navigate = useCallback((next, { teamId = null, replace = false, restart = replace || pages[next]?.layout !== 'workspace' } = {}) => {
    if(next==='continue'&&!records().length)next='login';
    if(!restart && next===pageRef.current && teamId===teamIdRef.current){
      if(replace)commitRoute(next, { teamId, replace });
      return;
    }
    clearProof(); setFieldIssue(null); setFailure(''); setNotice('');
    commitRoute(next, { teamId, replace, restart: true });
    setStaySignedIn(next === 'register');
    if (next === 'forgot') setEmail(value => value.includes('@') ? value : '');
  }, [clearProof, commitRoute, pageRef, teamIdRef]);

  const sessionState = useSessionController({
    runtime, page, pageRef, revision, revisionRef, commitRoute, navigate, perform: (action, intent, options) => perform(action, intent, options),
    clearProof,
    setEmail, setStaySignedIn, setNotice, setFailure,
  });
  const { selection, selectionKey, selectedRef, user, profile, session,
    available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting,
    connection, expired, setExpired, checkSelected, choose } = sessionState;

  const { busy, inFlight, perform } = useOperationFeedback({
    pageRef, revisionRef, selectedRef, checkSelected, navigate, cooldown,
    setFailure, setFieldIssue, setNotice,
  });

  // A remembered address is not a resumable session. Do not render an empty chooser.
  useEffect(()=>{
    if(page==='continue'&&!busy&&(!available.length||(!verifiedCandidates.length&&!candidatesPending&&!candidateUnavailable)))commitRoute('login',{ replace: true });
  },[page,busy,available.length,verifiedCandidates.length,candidatesPending,candidateUnavailable]);

  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = canRenderWorkspace(page, selection, user);
  // Back/forward is an ordinary navigation. Never restore a transient proof.
  onBack.current = (next,id) => {
    if (inFlight.current || expired) { commitRoute(pageRef.current, { replace: true, teamId: teamIdRef.current }); return; }
    if (next && protectedPages.includes(next)) {
      if (!selectedRef.current || !user) { commitRoute('login', { replace: true }); return; }
      navigate(next, { teamId: id, replace: true });
      return;
    }
    if (next) {
      if (selectedRef.current && next !== 'forgot') choose(null, next);
      navigate(next, { replace: true });
    } else {
      if (selectedRef.current && user) navigate('account');
      else navigate('login');
    }
  };
  const backToAccount = useCallback(() => navigate(session && user ? 'account' : 'login'), [navigate, session, user]);
  const sessionPending = pages[page]?.access === 'session' && !(selection && user);
  const viewPage = sessionPending ? 'loading' : page;
  const displayPage = chooserWaiting || sessionPending ? 'loading' : page;
  const navigation = useMemo(() => ({ page, teamId, revision, revisionRef, pageRef, teamIdRef, navigate, backToAccount, viewPage, displayPage }),
    [page, teamId, revision, revisionRef, pageRef, teamIdRef, navigate, backToAccount, viewPage, displayPage]);
  // State projections share the controller's data; no second session store.
  const sessionValue = useMemo(() => ({ selection, selectionKey, selectedRef, user, profile, session }),
    [selection, selectionKey, selectedRef, user, profile, session]);
  const candidates = useMemo(() => ({ available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting }),
    [available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting]);
  // Do not make commands stable by forwarding to the latest render: callers
  // must retain the original route/session captures used by admission guards.
  const sessionActions = {
    choose, checkSelected,
    verifyCandidates: sessionState.verifyCandidates,
    retrySelection: sessionState.retrySelection,
    openAccountChooser: sessionState.openAccountChooser,
    addAccount: sessionState.addAccount,
    continueSession: sessionState.continueSession,
    retryCandidateCheck: sessionState.retryCandidateCheck,
    acceptSession: sessionState.acceptSession,
    logout: sessionState.logout,
    afterMFADisabled: sessionState.afterMFADisabled,
    revokeAction: sessionState.revokeAction,
    signInMethodChanged: sessionState.signInMethodChanged,
    onPasswordReset: sessionState.onPasswordReset,
    onPasswordChanged: sessionState.onPasswordChanged,
    onAccountDeleted: sessionState.onAccountDeleted,
    onEmailChanged: sessionState.onEmailChanged,
    onProfileSaved: sessionState.onProfileSaved,
  };
  const visibleFieldIssue = fieldIssue && fieldIssue.scope.page === page &&
    fieldIssue.scope.epoch === revision &&
    (fieldIssue.scope.record ? sameRecord(selection,fieldIssue.scope.record) : !selection)
    ? fieldIssue : null;
  const serverErrors = useMemo(() => visibleFieldIssue
    ? {[visibleFieldIssue.field]:visibleFieldIssue.code} : emptyServerErrors,
    [visibleFieldIssue]);
  const operation = useMemo(() => ({ busy, perform }), [busy, perform]);
  const feedback = useMemo(() => ({ failure, notice, connection, expired, setFailure, setNotice, serverErrors, clearFieldError }),
    [failure, notice, connection, expired, serverErrors, clearFieldError]);
  const auth = useMemo(() => ({ email, setEmail, staySignedIn, setStaySignedIn }),
    [email, staySignedIn]);
  const account = useMemo(() => ({ newEmail, setNewEmail }), [newEmail]);
  const flow = useMemo(() => ({ ...flowControl, clearProof, transition: commitRoute }), [flowControl, clearProof, commitRoute]);

  return <NavigationContext.Provider value={navigation}>
    <SessionContext.Provider value={sessionValue}>
      <SessionCandidatesContext.Provider value={candidates}>
        <SessionActionsContext.Provider value={sessionActions}>
      <OperationContext.Provider value={operation}>
      <FeedbackContext.Provider value={feedback}>
        <AuthContext.Provider value={auth}>
          <AccountContext.Provider value={account}>
            <ClockContext.Provider value={clock}>
              <FlowContext.Provider value={flow}>
              <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
                <RuntimeBoundary key={signedInWorkspace ? 'workspace' : 'auth'}><AppRoutes/></RuntimeBoundary>
                {expired && <RuntimeBoundary><SessionExpiredDialog busy={busy} expired={expired}
                  signOut={()=>{setExpired(null);navigate('continue')}}
                  signIn={()=>{setEmail(expired.reason==='email_changed'?'':expired.user.email);setExpired(null);navigate('login')}}/></RuntimeBoundary>}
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
  </NavigationContext.Provider>;
}
