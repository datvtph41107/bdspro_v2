import { message, errorMessage } from '../core/i18n/index.js';
import React, { useEffect, useRef, useState } from 'react';
import { prepareRoute, SessionExpiredDialog as expiredFeature } from '../routes/load.js';
import AppRoutes from '../routes/index.jsx';
import { NavigationContext, SessionContext, FeedbackContext, AuthContext, AccountContext, ClockContext } from './context.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { useAction } from '../hooks/useAction.js';
import { useCountdown } from '../hooks/useCountdown.js';
import { isSessionInvalid } from '../core/http/error.js';
import { pages, canRenderWorkspace, protectedPages } from '../routes/pages.js';
import { useNavigation } from '../routes/useNavigation.js';
import { records, sameRecord } from '../core/session/session-store.js';
import { useSessionController } from './useSessionController.js';
import { useIdentityFlows } from './useIdentityFlows.js';

const SessionExpiredDialog = expiredFeature.Component;

export default function ApplicationProvider({ runtime }) {
  const { initialResetLink, initialRegistrationLink, initialCallback, initialRecord, legacyDiscarded, initialPage } = runtime;
  const { page, teamId, pageRef, teamIdRef, setPage, onBack } = useNavigation(initialPage, next => {
    // A committed workspace navigation may preload code only after restore.
    const ready = user && sameRecord(selection, selectedRef.current);
    prepareRoute(pages[next]?.access === 'session' && !ready ? 'loading' : next);
  });
  const [email, setEmail] = useState(initialRegistrationLink?.email || initialResetLink?.email || '');
  const [staySignedIn, setStaySignedIn] = useState(initialCallback?.from === 'register');
  const [fieldError, setFieldError] = useState('');
  const [notice, setNotice] = useState(initialCallback?.error ? errorMessage(initialCallback.error) : initialCallback?.intent === 'link' && !initialRecord ? message('app.App.linkingSessionMissing') : legacyDiscarded ? message('app.App.storageUpgraded') : '');
  const [failure, setFailure] = useState('');
  const { now, seconds, cooldown, clearCountdown } = useCountdown(['mfa-login','mfa-enrollment','register-code'].includes(page));
  const sessionState = useSessionController({
    runtime, page, pageRef, setPage, navigate, perform: action => perform(action),
    clearProof, clearPrimaryLogin: () => identity.primaryLogin.clear(),
    setEmail, setStaySignedIn, setNotice, setFailure,
  });
  const { selection, selectedRef, session, user, available, verifiedCandidates,
    candidateUnavailable, candidatesPending, connection, expired, setExpired,
    checkSelected, choose, selectionKey } = sessionState;

  const { busy, inFlight, perform } = useAction({
    capture: () => selectedRef.current,
    onStart: () => { setFailure(''); setFieldError(''); setNotice(''); },
    onError: async (err, requestSelection) => {
      if (isSessionInvalid(err) && requestSelection) {
        const status = await checkSelected(requestSelection, pageRef.current !== 'google-link');
        if (status && sameRecord(selectedRef.current, requestSelection)) setFailure(message('app.App.the_request_could_not_be'));
        return;
      }
      // A late error from a different account must not mutate this account's UI.
      if ((requestSelection || selectedRef.current) && !sameRecord(selectedRef.current, requestSelection)) return;
      if (err.retryAfter) cooldown(err.retryAfter);
      const code = err.code || err.message;
      if (pageRef.current === 'register' && ['email_already_exists','invalid_username','username_already_exists'].includes(code)) { setFieldError(code); return; }
      setFailure(errorMessage(err.code||err.message,err.status));
    },
  });

  // A remembered address is not a resumable session. Do not render an empty chooser.
  useEffect(()=>{
    if(page==='continue'&&!busy&&(!available.length||(!verifiedCandidates.length&&!candidatesPending&&!candidateUnavailable)))setPage('login',true);
  },[page,busy,available.length,verifiedCandidates.length,candidatesPending,candidateUnavailable]);

  const identity = useIdentityFlows({
    runtime, page, pageRef, setPage, navigate, clearProof, sessionState,
    email, setEmail, staySignedIn, busy, now, seconds, perform, cooldown, setNotice, setFailure,
  });
  const { primaryLogin, google, accountChanges, registration, recovery, register } = identity;

  function clearProof() {
    identity.clear();
    clearCountdown();
  }
  function navigate(next, id=null, replace=false) {
    if(next==='continue'&&!records().length)next='login';
    clearProof(); setFieldError(''); setFailure(''); setNotice(''); setPage(next,replace,id);
    setStaySignedIn(next === 'register');
    if (next === 'forgot' && !email.includes('@')) setEmail('');
  }
  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = canRenderWorkspace(page, selection, user);
  function navigateWorkspace(next,id=null,replace=false) {
    if(next===page&&id===teamId&&!replace)return;
    navigate(next,id,replace);
  }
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
  const backToAccount = () => navigate(session && user ? 'account' : 'login');
  const chooserWaiting = sessionState.chooserWaiting;
  const sessionPending = pages[page]?.access === 'session' && !(selection && user);
  const viewPage = sessionPending ? 'loading' : page;
  const displayPage = chooserWaiting || sessionPending ? 'loading' : page;
  const navigation = { page, teamId, pageRef, teamIdRef, navigate, navigateWorkspace, backToAccount, viewPage, displayPage };
  const feedback = { busy, failure, notice, connection, expired, perform, setFailure };
  const auth = { email, setEmail, staySignedIn, setStaySignedIn, signInWithPassword: primaryLogin.signIn,
    fieldError, setFieldError, register, verifyFactor: primaryLogin.verifyFactor, mfaLogin: primaryLogin.proof,
    registration, recovery, startGoogle: google.start };
  const account = { saveProfile: accountChanges.saveProfile, newEmail: accountChanges.newEmail,
    setNewEmail: accountChanges.setNewEmail, changeEmail: accountChanges.changeEmail,
    emailChangeAuthorization: accountChanges.emailChangeAuthorization, emailChangeLink: accountChanges.emailChangeLink,
    changePassword: accountChanges.changePassword, deleteAccount: accountChanges.deleteAccount,
    changeGoogleConnection: google.change, clearProof };

  return <NavigationContext.Provider value={navigation}>
    <SessionContext.Provider value={sessionState}>
      <FeedbackContext.Provider value={feedback}>
        <AuthContext.Provider value={auth}>
          <AccountContext.Provider value={account}>
            <ClockContext.Provider value={{ now, seconds }}>
              <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
                <RuntimeBoundary key={signedInWorkspace ? 'workspace' : 'auth'}><AppRoutes/></RuntimeBoundary>
                {expired && <RuntimeBoundary><SessionExpiredDialog busy={busy} expired={expired}
                  signOut={()=>{setExpired(null);navigate('continue')}}
                  signIn={()=>{setEmail(expired.reason==='email_changed'?'':expired.user.email);setExpired(null);navigate('login')}}/></RuntimeBoundary>}
              </main>
            </ClockContext.Provider>
          </AccountContext.Provider>
        </AuthContext.Provider>
      </FeedbackContext.Provider>
    </SessionContext.Provider>
  </NavigationContext.Provider>;
}
