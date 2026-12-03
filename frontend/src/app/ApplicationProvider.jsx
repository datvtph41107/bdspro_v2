import { message, errorMessage, requestErrorMessage } from '../core/i18n/index.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { prepareRoute, SessionExpiredDialog as expiredFeature } from '../routes/load.js';
import AppRoutes from '../routes/index.jsx';
import { NavigationContext, SessionContext, FeedbackContext, AuthContext, AccountContext, ClockContext, FlowContext } from './context.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { useAction } from '../hooks/useAction.js';
import { useCooldown } from '../hooks/useCountdown.js';
import { isSessionInvalid, isRequestTimeout, requestErrorCode } from '../core/http/error.js';
import { pages, canRenderWorkspace, protectedPages } from '../routes/pages.js';
import { useNavigation } from '../routes/useNavigation.js';
import { records, sameRecord } from '../core/session/session-store.js';
import { useSessionController } from './useSessionController.js';
import { emptyServerErrors, serverFieldIssue } from '../core/validation/server-errors.js';

const SessionExpiredDialog = expiredFeature.Component;

export default function ApplicationProvider({ runtime }) {
  const { initialResetLink, initialRegistrationLink, initialCallback, initialRecord, legacyDiscarded, initialPage } = runtime;
  const { page, teamId, revision, revisionRef, pageRef, teamIdRef, setPage, onBack } = useNavigation(initialPage, next => {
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
  const navigate = useCallback((next, id=null, replace=false) => {
    if(next==='continue'&&!records().length)next='login';
    clearProof(); setFieldIssue(null); setFailure(''); setNotice(''); setPage(next, replace, id, { restart: true });
    setStaySignedIn(next === 'register');
    if (next === 'forgot') setEmail(value => value.includes('@') ? value : '');
  }, [clearProof, setPage]);

  const sessionState = useSessionController({
    runtime, page, pageRef, revisionRef, setPage, navigate, perform: action => perform(action),
    clearProof,
    setEmail, setStaySignedIn, setNotice, setFailure,
  });
  const { selection, selectedRef, session, user, available, verifiedCandidates,
    candidateUnavailable, candidatesPending, connection, expired, setExpired,
    checkSelected, choose } = sessionState;

  const { busy, inFlight, perform } = useAction({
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
        navigate('sign-in-timeout', null, true);
        return;
      }
      const issue = serverFieldIssue(scope,pageRef.current,code);
      if (issue) { setFieldIssue(issue); return; }
      setFailure(pageRef.current === 'login' && code === 'invalid_credentials'
        ? message('errors.invalid_credentials')
        : requestErrorMessage(err));
    },
  });

  // A remembered address is not a resumable session. Do not render an empty chooser.
  useEffect(()=>{
    if(page==='continue'&&!busy&&(!available.length||(!verifiedCandidates.length&&!candidatesPending&&!candidateUnavailable)))setPage('login',true);
  },[page,busy,available.length,verifiedCandidates.length,candidatesPending,candidateUnavailable]);

  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = canRenderWorkspace(page, selection, user);
  const navigateWorkspace = useCallback((next, id=null, replace=false) => {
    if (next === pageRef.current && id === teamIdRef.current && !replace) return;
    navigate(next, id, replace);
  }, [navigate, pageRef, teamIdRef]);
  // Back/forward is an ordinary navigation. Never restore a transient proof.
  onBack.current = (next,id) => {
    if (inFlight.current || expired) { setPage(pageRef.current, true,teamIdRef.current); return; }
    if (next && protectedPages.includes(next)) {
      if (!selectedRef.current || !user) { setPage('login', true); return; }
      navigateWorkspace(next,id,true);
      return;
    }
    if (next) {
      if (selectedRef.current && next !== 'forgot') choose(null, next);
      navigate(next,null,true);
    } else {
      if (selectedRef.current && user) navigateWorkspace('account');
      else navigate('login');
    }
  };
  const backToAccount = useCallback(() => navigate(session && user ? 'account' : 'login'), [navigate, session, user]);
  const chooserWaiting = sessionState.chooserWaiting;
  const sessionPending = pages[page]?.access === 'session' && !(selection && user);
  const viewPage = sessionPending ? 'loading' : page;
  const displayPage = chooserWaiting || sessionPending ? 'loading' : page;
  const navigation = useMemo(() => ({ page, teamId, revision, revisionRef, pageRef, teamIdRef, setPage, navigate, navigateWorkspace, backToAccount, viewPage, displayPage }),
    [page, teamId, revision, revisionRef, pageRef, teamIdRef, setPage, navigate, navigateWorkspace, backToAccount, viewPage, displayPage]);
  // Context values change only when their declared inputs change. Session
  // callbacks still retain their own existing captures.
  const visibleFieldIssue = fieldIssue && fieldIssue.scope.page === page &&
    fieldIssue.scope.epoch === revisionRef.current &&
    (fieldIssue.scope.record ? sameRecord(selection,fieldIssue.scope.record) : !selection)
    ? fieldIssue : null;
  const serverErrors = useMemo(() => visibleFieldIssue
    ? {[visibleFieldIssue.field]:visibleFieldIssue.code} : emptyServerErrors,
    [visibleFieldIssue]);
  const feedback = useMemo(() => ({ busy, failure, notice, connection, expired, perform, setFailure, setNotice, serverErrors, clearFieldError }),
    [busy, failure, notice, connection, expired, perform, serverErrors, clearFieldError]);
  const auth = useMemo(() => ({ email, setEmail, staySignedIn, setStaySignedIn }),
    [email, staySignedIn]);
  const account = useMemo(() => ({ newEmail, setNewEmail, clearProof }),
    [newEmail, clearProof]);

  return <NavigationContext.Provider value={navigation}>
    <SessionContext.Provider value={sessionState}>
      <FeedbackContext.Provider value={feedback}>
        <AuthContext.Provider value={auth}>
          <AccountContext.Provider value={account}>
            <ClockContext.Provider value={clock}>
              <FlowContext.Provider value={flowControl}>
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
    </SessionContext.Provider>
  </NavigationContext.Provider>;
}
