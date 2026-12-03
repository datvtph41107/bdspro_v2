import { message, errorMessage } from './core/i18n/index.js';
import React, { useEffect, useRef, useState } from 'react';
import { routeComponents, prepareRoute } from './routes/components.js';
import RuntimeBoundary from './components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { useRegistration } from './hooks/useRegistration.js';
import { usePasswordRecovery } from './hooks/usePasswordRecovery.js';
import { useGoogleConnection } from './hooks/useGoogleConnection.js';
import { useAccountChanges } from './hooks/useAccountChanges.js';
import { useStepUp } from './hooks/useStepUp.js';
import { useAccountRead } from './hooks/useAccountRead.js';
import { useAction } from './hooks/useAction.js';
import { useCountdown } from './hooks/useCountdown.js';
import { isSessionInvalid } from './core/http/error.js';
import { mfaLoginChallenge } from './core/security/mfa-login.js';
import { pages, canRenderWorkspace } from './routes/pages.js';
import { protectedPages } from './routes/history.js';
import { usePage } from './routes/usePage.js';
import { useSession } from './hooks/useSession.js';
import { rememberedAccounts, rememberAccount, removeRememberedAccounts } from './core/session/remembered-accounts.js';
import { records, removeRecord, sameRecord, sessionKey, publishSessionChange } from './core/session/session-store.js';

const { AuthRuntime, WorkspaceRuntime, SessionExpiredDialog } = routeComponents;

export default function App({ runtime }) {
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord, requestedPage, requestedTeamId, initialPage, sessionRuntime } = runtime;
  const { page, teamId, pageRef, teamIdRef, setPage, onBack } = usePage(initialPage, next => {
    // A committed workspace navigation may preload code only after restore.
    const ready = user && sameRecord(selection, selectedRef.current);
    prepareRoute(pages[next]?.layout === 'workspace' && !ready ? 'loading' : next);
  });
  // A deep link is a one-time startup target for the initial session only.
  // Keep the page and its route parameter together.
  const restoreTarget = useRef(initialRecord && protectedPages.includes(requestedPage)
    ? { page: requestedPage, teamId: requestedTeamId }
    : null);
  const [currentTeam,setCurrentTeam]=useState(null);
  const [routeTeam,setRouteTeam]=useState(null);
  const [expired, setExpired] = useState(null);
  const [email, setEmail] = useState(initialRegistrationLink?.email || initialResetLink?.email || '');
  const [staySignedIn, setStaySignedIn] = useState(initialCallback?.from === 'register');
  const [mfaLogin, setMFALogin] = useState(null);
  const [fieldError, setFieldError] = useState('');
  const [notice, setNotice] = useState(initialCallback?.error ? errorMessage(initialCallback.error) : initialCallback?.intent === 'link' && !initialRecord ? message('app.App.linkingSessionMissing') : legacyDiscarded ? message('app.App.storageUpgraded') : '');
  const [failure, setFailure] = useState('');
  const { now, seconds, cooldown, clearCountdown } = useCountdown(['mfa-login','mfa-enrollment','register-code'].includes(page));
  const { selection, selectedRef, session, user, profile, available, verifiedCandidates, candidateUnavailable, candidatesPending, connection,
    choose, applyProfile, forgetInvalid, checkSelected, verifyCandidates, refreshRegistry, retrySelection } = useSession({
    initialRecord, sessionRuntime, page, pageRef,
    onSelect: nextPage => {
      restoreTarget.current = null;
      setMFALogin(null);
      resetStepUp();setCurrentTeam(null);setRouteTeam(null);
      setPage(nextPage==='continue'&&!records().length?'login':nextPage);
    },
    onExpire: (record, reason) => {
      const previousPage = pageRef.current;
      const recovery = ['forgot','email-sent','reset-link','reset-success','register-code','register-link','register-verified'].includes(previousPage);
      choose(null, recovery ? previousPage : 'continue');
      if (!recovery) {
        clearProof(); setExpired({ user: record.user, reason });
      }
    },
    onRestore: data => {
      if (pageRef.current === 'loading') {
        setFailure('');
        const target = restoreTarget.current;
        restoreTarget.current = null;
        const next = data.onboardingCompleted ? target?.page ?? 'account' : 'onboarding';
        const id = data.onboardingCompleted ? target?.teamId ?? null : null;
        // The server snapshot is already valid, even before React commits user state.
        prepareRoute(next);
        setPage(next, true,id);
      } else if (pages[pageRef.current]?.layout === 'workspace') {
        setFailure('');
        prepareRoute(pageRef.current);
      }
    },
    onFailure: setFailure,
  });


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

  const registration = useRegistration({
    initialToken: initialRegistrationLink?.token,
    seconds, cooldown, perform,
    onBegin: () => {
      setPage('register-code');
    },
    onVerified: address => {
      setEmail(address);
      setPage('register-verified');
    },
    onNotice: setNotice,
  });

  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, email, perform, cooldown,
    onSent: address => { setEmail(address); setPage('email-sent'); },
    onNotice: setNotice,
    onFailure: setFailure,
    onReset: async (address, current) => {
      // A completed server mutation must reconcile revoked sessions even if
      // the user no longer owns the recovery screen.
      const record = selectedRef.current;
      if (record?.user.email === address) await checkSelected(record, false, true);
      await verifyCandidates();
      const saved = rememberedAccounts().find(account => account.email === address);
      if (saved && !records().some(item => item.user.email === address)) rememberAccount(saved, 'expired');
      refreshRegistry();
      publishSessionChange();
      if (current()) {
        choose(null, 'reset-success');
        setEmail(address);
        navigate('reset-success');
      }
    },
  });

  useEffect(() => {
    if (initialRegistrationLink) void registration.verifyLink(email);
  }, []);

  async function acceptPrimaryLogin(data, browserToken, current = () => true) {
    const pending = mfaLoginChallenge(data, browserToken);
    if (!pending) {
      await acceptSession(data, current);
      return;
    }
    if (!current()) return;
    // Do not persist proof/browser token, and never enter the session registry.
    // Other registered accounts are untouched.
    clearProof();
    choose(null, 'mfa-login');
    setMFALogin(pending);
  }

  useEffect(() => {
    if (page !== 'mfa-login' || busy || !mfaLogin || now < mfaLogin.deadline) return;
    navigate('login');
    setFailure(errorMessage('invalid_or_expired_mfa_proof'));
  }, [page, busy, mfaLogin, now]);

  async function acceptSession(data, current = () => true) {
    let record, snapshot;
    try {
      record = await sessionRuntime.accept(data, async candidate => {
        const result = await sessionRuntime.inspectProfile(candidate);
        if (result.kind === 'valid') snapshot = result.result;
        return result;
      });
    } catch (err) {
      if (current()) { choose(null, 'continue'); throw err; }
      refreshRegistry();
      return;
    }
    // A server-issued cookie may survive a route change. Register its metadata,
    // but never switch the user's current selection from a superseded operation.
    if (!current()) { refreshRegistry(); return; }
    clearProof();
    setStaySignedIn(false);
    setExpired(null);
    // accept() saved the candidate to localStorage, notifying other tabs.
    // Do not broadcast a second invalidation to this just-confirmed selection.
    choose(record, 'loading', snapshot);
    setNotice('');
  }

  async function continueSession(record) {
    const result = await sessionRuntime.inspectProfile(record);
    if (result.kind === 'unavailable') {
      if (result.profileInconsistent) {
        setFailure(message('feedback.useSession.could_not_load_profile_retry'));
        return;
      }
      throw result.error;
    }
    if (result.kind === 'invalid') {
      forgetInvalid(record, result.reason);
      if (pageRef.current !== 'continue' || selectedRef.current) return;
      setEmail(record.user.email);
      navigate('login');
      setNotice(message('app.App.session_expired_sign_in_again'));
      return;
    }
    if (pageRef.current !== 'continue' || selectedRef.current) return;
    clearProof();
    setExpired(null);
    choose(record, 'loading', result.result);
  }

  function openAccountChooser() {
    clearProof();
    setFailure('');
    setNotice('');
    choose(null, 'continue');
  }

  function addAccount() {
    choose(null, 'login');
    setEmail('');
    navigate('login');
  }

  const accountRead = useAccountRead({
    page, pageRef, selection, selectedRef, enabled: Boolean(user),
    onInvalidSession: record => checkSelected(record, true),
  });
  const activeSessions = page === 'sessions' ? accountRead.data?.sessions ?? null : null;
  const methods = page === 'authorized-apps' ? accountRead.data : null;
  const mfaStatus = page === 'mfa-settings' ? accountRead.data : null;

  const { sensitivePage, stepUp, stepUpReady, stepUpDisabled, stepUpBody, resetStepUp,
    factor: stepUpFactor, setFactor: setStepUpFactor, code: stepUpCode, setCode: setStepUpCode, failed:stepUpFailed, retry:retryStepUp } = useStepUp({
    page, pageRef, selection, selectedRef, enabled: Boolean(user),
    onInvalidSession: record=>checkSelected(record,true),
  });

  const google = useGoogleConnection({
    initialCallback, pageRef, selectedRef, staySignedIn, perform, stepUpBody,
    onPrimaryLogin: acceptPrimaryLogin, onConnectionChanged: signInMethodChanged,
    onLinkFinished: () => { setStepUpCode(''); setPage('account'); },
    clearStepUpCode: () => setStepUpCode(''),
  });

  const accountChanges = useAccountChanges({
    initialEmailChangeLink, initialEmailChangeAuthorization,
    pageRef, selectedRef, user, perform, stepUpBody,
    clearStepUpCode: () => setStepUpCode(''),
    onMailboxSent: () => setPage('change-email-mailbox-sent'),
    onVerificationSent: (result, origin) => {
      cooldown(result.retryAfter || 60);
      setPage(origin === 'change-email-authorize' ? 'change-email-sent-mailbox' : 'change-email-sent');
      setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
    },
    onPasswordChanged: async (record, current) => {
      forgetInvalid(record, 'password_changed');
      if (current()) {
        setExpired(null);
        choose(null, 'password-changed');
        setEmail(record.user.email);
        clearProof();
      }
      publishSessionChange();
      await verifyCandidates();
    },
    onAccountDeleted: (record, current) => {
      for (const candidate of records()) {
        if (candidate.user.id === record.user.id) removeRecord(candidate);
      }
      removeRememberedAccounts(account => account.id === record.user.id || account.email === record.user.email);
      if (current()) {
        choose(null, 'login');
        clearProof();
        setEmail('');
        setExpired(null);
        setNotice(message('feedback.account-actions.your_account_was_permanently_deleted'));
      } else refreshRegistry();
      publishSessionChange();
    },
    onEmailChanged: async (result, current) => {
      forgetInvalid(result.record, 'email_changed');
      if (current() && (!selectedRef.current || sameRecord(selectedRef.current, result.record))) {
        setExpired(null);
        choose(null, 'email-changed');
        setEmail(result.email);
        clearProof();
      }
      publishSessionChange();
      await verifyCandidates();
      const replacement = records().find(item => item.user.id === result.record.user.id && item.user.email === result.email);
      rememberAccount({ ...result.record.user, email: result.email }, replacement ? 'active' : 'expired', true);
      refreshRegistry();
    },
    onProfileSaved: (record, data, origin) => {
      if (!applyProfile(record, data)) return;
      setPage(origin === 'profile' ? 'profile' : 'account');
      setNotice(message('feedback.account-actions.profile_saved'));
      return data;
    },
  });

  async function afterMFADisabled(record) {
    // Revalidate other candidates rather than erasing new sessions that may
    // have been issued after the confirmed server mutation.
    forgetInvalid(record,'logout_all');
    publishSessionChange();
    await verifyCandidates();
    if(sameRecord(selectedRef.current,record)){
      choose(null,'login');
      clearProof();
      setEmail(record.user.email);
      setExpired(null);
      setNotice(message('app.App.two_factor_authentication_was_disabled'));
    }else if(!selectedRef.current&&pageRef.current==='continue'){
      setExpired(null);
      navigate('login');
      setEmail(record.user.email);
      setNotice(message('app.App.two_factor_authentication_was_disabled'));
    }
  }

  async function signInMethodChanged(record, reason, current) {
    forgetInvalid(record, reason);
    if (current()) {
      setExpired(null);
      choose(null, reason === 'google_linked' ? 'google-linked' : 'google-unlinked');
      setEmail(record.user.email);
      clearProof();
    }
    publishSessionChange();
    await verifyCandidates();
  }

  async function revokeAction(action, id) {
    const record = selectedRef.current;
    if (!record) return;
    await perform(async () => {
      const { sessionService } = await import('./services/sessionService.js');
      if (pageRef.current !== 'sessions' || !sameRecord(selectedRef.current, record)) return;
      if (action === 'all') await sessionService.revokeAll(record.id);
      else if (action === 'others') await sessionService.revokeOthers(record.id);
      else await sessionService.revokeSession(id, record.id);
      publishSessionChange();
      await verifyCandidates();
      if (action === 'all') {
        forgetInvalid(record, 'logout_all');
        if (sameRecord(selectedRef.current, record)) {
          choose(null, 'continue');
          setNotice(message('app.App.signed_out_everywhere'));
        }
      } else {
        if (sameRecord(selectedRef.current, record) && pageRef.current === 'sessions') {
          accountRead.refresh();
          setNotice(message('app.App.session_revoked'));
        }
      }
    });
  }
  function clearProof() {
    setMFALogin(null);
    registration.clear(); recovery.clear(); google.clear(); accountChanges.clear(); resetStepUp(); clearCountdown();
  }
  function navigate(next, id=null, replace=false) {
    if(next==='continue'&&!records().length)next='login';
    clearProof(); setFieldError(''); setFailure(''); setNotice(''); setPage(next,replace,id);
    setStaySignedIn(next === 'register');
    if (next === 'forgot' && !email.includes('@')) setEmail('');
  }
  function register(input) {
    return perform(async () => {
      const address=email.trim().toLowerCase();
      try {
        const {submitRegistration}=await import('./app/actions/auth-actions.js');
        if(pageRef.current!=='register')return;
        const data=await submitRegistration({...input,address});
        if(pageRef.current==='register')registration.begin(data,address);
      } catch(error) {
        if(pageRef.current==='register'&&error.status===503&&error.body?.browserToken)registration.begin(error.body,address);
        throw error;
      }
    });
  }

  function signInWithPassword(password) {
    return perform(async()=>{
      const {submitLogin}=await import('./app/actions/auth-actions.js');
      if(pageRef.current!=='login')return;
      const {data,browserToken}=await submitLogin({email,password,staySignedIn});
      await acceptPrimaryLogin(data,browserToken);
    });
  }

  function verifyFactor(input) {
    return perform(async()=>{
      try {
        const {submitMFA}=await import('./app/actions/auth-actions.js');
        if(pageRef.current!=='mfa-login')return;
        const data=await submitMFA(mfaLogin,input);
        await acceptSession(data);
      }catch(error){
        if(error.message==='invalid_or_expired_mfa_proof')navigate('login');
        throw error;
      }
    });
  }

  async function logout() {
    await perform(async () => {
      const record = selectedRef.current;
      if (!record) return;
      const { sessionService } = await import('./services/sessionService.js');
      if (!sameRecord(selectedRef.current, record)) return;
      await sessionService.logout(record.id);
      forgetInvalid(record, 'logout');
      publishSessionChange();
      if (sameRecord(selectedRef.current, record)) {
        choose(null, 'continue');
        clearProof();
        setNotice(message('app.App.a_ang_xuat'));
      }
    });
  }


  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = canRenderWorkspace(page, selection, user);
  const selectionKey=sessionKey(selection);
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
  const chooserWaiting = page === 'continue' && !verifiedCandidates.length;
  const workspacePending = pages[page]?.layout === 'workspace' && !signedInWorkspace;
  const displayPage = chooserWaiting || workspacePending ? 'loading' : page;
  const common = {
    page, selectionKey, selection, user, profile, busy, failure, notice, connection, expired,
    navigate, perform, startGoogle: google.start, setEmail, addAccount, openAccountChooser, verifyCandidates,
    now, seconds, saveProfile: accountChanges.saveProfile, backToAccount, available,
    newEmail: accountChanges.newEmail, changeEmail: accountChanges.changeEmail,
  };

  return (
    <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
      <RuntimeBoundary key={signedInWorkspace ? 'workspace' : 'auth'}>
        {signedInWorkspace
          ? <WorkspaceRuntime scope={{ ...common, teamId, accountRead, methods, mfaStatus, afterMFADisabled, selectedRef, checkSelected, navigateWorkspace, currentTeam, setCurrentTeam, setRouteTeam, pageRef, teamIdRef, activeSessions, revokeAction, choose, clearProof, setNewEmail: accountChanges.setNewEmail, changePassword: accountChanges.changePassword, deleteAccount: accountChanges.deleteAccount, session, changeGoogleConnection: google.change, routeTeam, logout, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled }}/>
          : <AuthRuntime scope={{ ...common, page: workspacePending ? 'loading' : page,
              displayPage, emailChangeAuthorization: accountChanges.emailChangeAuthorization, emailChangeLink: accountChanges.emailChangeLink, email, staySignedIn, setStaySignedIn, signInWithPassword, fieldError, setFieldError, register, retrySelection, chooserWaiting, candidateUnavailable, candidatesPending, verifiedCandidates, continueSession, verifyFactor, setFailure, mfaLogin, registration, recovery }}/>}
      </RuntimeBoundary>
      {expired && <RuntimeBoundary><SessionExpiredDialog busy={busy} expired={expired} signOut={()=>{setExpired(null);navigate('continue')}} signIn={()=>{setEmail(expired.reason==='email_changed'?'':expired.user.email);setExpired(null);navigate('login')}}/></RuntimeBoundary>}
    </main>
  );
}

