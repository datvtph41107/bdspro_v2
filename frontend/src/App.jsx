import { message, errorMessage } from './core/i18n/index.js';
import React, { useEffect, useRef, useState } from 'react';
import { routeComponents, prepareRoute } from './routes/components.js';
import RuntimeBoundary from './components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { useRegistration } from './hooks/useRegistration.js';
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
import { saveOAuthAttempt } from './core/security/auth-links.js';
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
  const restorePage = useRef(initialRecord && protectedPages.includes(requestedPage) ? requestedPage : 'account');
  const restoreTeamId=useRef(initialRecord ? requestedTeamId : null);
  const [currentTeam,setCurrentTeam]=useState(null);
  const [routeTeam,setRouteTeam]=useState(null);
  const [expired, setExpired] = useState(null);
  const [email, setEmail] = useState(initialRegistrationLink?.email || initialResetLink?.email || '');
  const [newEmail, setNewEmail] = useState('');
  const [emailChangeLink, setEmailChangeLink] = useState(initialEmailChangeLink);
  const [emailChangeAuthorization, setEmailChangeAuthorization] = useState(initialEmailChangeAuthorization);
  const [staySignedIn, setStaySignedIn] = useState(initialCallback?.from === 'register');
  const [mfaLogin, setMFALogin] = useState(null);
  const [resetToken, setResetToken] = useState(initialResetLink?.token || '');
  const [resetValidation, setResetValidation] = useState(initialResetLink ? 'loading' : 'invalid');
  const [resetValidationAttempt, setResetValidationAttempt] = useState(0);
  const [fieldError, setFieldError] = useState('');
  const [callback, setCallback] = useState(initialCallback);
  const [notice, setNotice] = useState(initialCallback?.error ? errorMessage(initialCallback.error) : initialCallback?.intent === 'link' && !initialRecord ? message('app.App.linkingSessionMissing') : legacyDiscarded ? message('app.App.storageUpgraded') : '');
  const [failure, setFailure] = useState('');
  const { now, seconds, cooldown, clearCountdown } = useCountdown(['mfa-login','mfa-enrollment','register-code'].includes(page));
  const { selection, selectedRef, session, user, profile, available, verifiedCandidates, candidateUnavailable, candidatesPending, connection,
    choose, applyProfile, forgetInvalid, checkSelected, verifyCandidates, refreshRegistry, retrySelection } = useSession({
    initialRecord, sessionRuntime, page, pageRef,
    onSelect: nextPage => {
      setMFALogin(null);
      resetStepUp();setCurrentTeam(null);setRouteTeam(null);
      setPage(nextPage==='continue'&&!records().length?'login':nextPage);
    },
    onExpire: (record, reason) => {
      const previousPage = pageRef.current;
      const recovery = ['forgot','email-sent','reset-link','reset-success','register-code','register-link','register-verified'].includes(previousPage);
      choose(null, recovery ? previousPage : 'continue');
      if (!recovery) {
        clearProof(); setCallback(null); setExpired({ user: record.user, reason });
      }
    },
    onRestore: data => {
      if (pageRef.current === 'loading') {
        setFailure('');
        const next = data.onboardingCompleted ? restorePage.current : 'onboarding';
        restorePage.current = 'account';
        const id=restoreTeamId.current;restoreTeamId.current=null;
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

  useEffect(() => {
    if (page !== 'reset-link' || !initialResetLink || !resetToken) return;
    setResetValidation('loading');
    const controller=new AbortController();
    import('./services/authService.js').then(({authService}) => {
      if (controller.signal.aborted || pageRef.current !== 'reset-link') return;
      return authService.validateResetLink({email:initialResetLink.email,resetToken:initialResetLink.token},{signal:controller.signal});
    })
      .then(()=>{if(!controller.signal.aborted&&pageRef.current==='reset-link')setResetValidation('valid')})
      .catch(error=>{if(!controller.signal.aborted&&pageRef.current==='reset-link'){
        setResetValidation(error.status===400?'invalid':'unavailable');
        setFailure(errorMessage(error.code||error.message,error.status));
      }});
    return()=>controller.abort();
  }, [page,resetToken,resetValidationAttempt]);

  useEffect(() => {
    if (initialRegistrationLink) void registration.verifyLink(email);
  }, []);

  // Handle the OAuth login callback once. No StrictMode double invocation.
  useEffect(() => {
    if (initialCallback?.intent === 'login') {
      perform(async () => {
        const origin = pageRef.current;
        try {
          const { authService } = await import('./services/authService.js');
          if (pageRef.current !== origin || selectedRef.current) return;
          const data = await authService.googleComplete(googleBody(initialCallback));
          await acceptPrimaryLogin(data, initialCallback.browserToken);
        } finally { setCallback(null); }
      });
    }
  }, []);

  async function acceptPrimaryLogin(data, browserToken) {
    const pending = mfaLoginChallenge(data, browserToken);
    if (!pending) {
      await acceptSession(data);
      return;
    }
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

  async function acceptSession(data) {
    let record, snapshot;
    try {
      record = await sessionRuntime.accept(data, async candidate => {
        const result = await sessionRuntime.inspectProfile(candidate);
        if (result.kind === 'valid') snapshot = result.result;
        return result;
      });
    } catch (err) { choose(null, 'continue'); throw err; }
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

  async function signInMethodChanged(record, reason) {
    forgetInvalid(record, reason);
    publishSessionChange();
    await verifyCandidates();
    if (sameRecord(selectedRef.current, record) || !selectedRef.current) {
      setExpired(null);
      choose(null, reason === 'google_linked' ? 'google-linked' : 'google-unlinked');
      setEmail(record.user.email);
      clearProof();
    }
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
    registration.clear(); setResetToken(''); setResetValidation('invalid'); setNewEmail(''); setEmailChangeLink(null); setEmailChangeAuthorization(null); resetStepUp(); clearCountdown();
  }
  function navigate(next, id=null, replace=false) {
    if(next==='continue'&&!records().length)next='login';
    clearProof(); setFieldError(''); setFailure(''); setNotice(''); setPage(next,replace,id);
    setStaySignedIn(next === 'register');
    if (next === 'forgot' && !email.includes('@')) setEmail('');
  }
  function googleBody(c, currentPassword) {
    return { code: c.code, state: c.state, browserToken: c.browserToken,
      ...(currentPassword === undefined ? {} : { password: currentPassword }) };
  }
  async function startGoogle(intent) {
    const record=selectedRef.current, origin=pageRef.current;
    const { authService } = await import('./services/authService.js');
    if(pageRef.current!==origin||(record?!sameRecord(selectedRef.current,record):Boolean(selectedRef.current)))return;
    const data = await authService.googleStart(intent, intent === 'link' ? session : undefined, intent === 'login' && staySignedIn);
    if(pageRef.current!==origin||(record?!sameRecord(selectedRef.current,record):Boolean(selectedRef.current)))return;
    const url = new URL(data.authorizationUrl);
    saveOAuthAttempt({
      intent, browserToken: data.browserToken, state: url.searchParams.get('state'), startedAt: Date.now(),
      staySignedIn: intent === 'login' && staySignedIn, from: page,
    });
    location.assign(url.href);
  }
  function changePassword(input) {
    return perform(async () => {
      const record = selectedRef.current;
      if (!record || !user?.hasPassword) throw new Error('password_not_set');
      try {
        const {submitPasswordChange}=await import('./app/actions/account-actions.js');
        if (pageRef.current !== 'change-password' || !sameRecord(selectedRef.current,record)) return;
        if (!await submitPasswordChange(record, input, stepUpBody(), candidate => pageRef.current === 'change-password' && sameRecord(selectedRef.current, candidate))) return;
        forgetInvalid(record, 'password_changed');
        publishSessionChange();
        await verifyCandidates();
        if (sameRecord(selectedRef.current, record) || !selectedRef.current) {
          setExpired(null);
          choose(null, 'password-changed');
          setEmail(record.user.email);
          clearProof();
        }
      } finally {
        if (sameRecord(selectedRef.current, record)) setStepUpCode('');
      }
    });
  }

  function deleteAccount(input) {
    return perform(async () => {
      const record = selectedRef.current;
      if (!record || !user?.hasPassword) throw new Error('password_not_set');
      try {
        const {submitAccountDeletion}=await import('./app/actions/account-actions.js');
        if (pageRef.current !== 'delete-account' || !sameRecord(selectedRef.current,record)) return;
        await submitAccountDeletion(record, input, stepUpBody());
        for (const candidate of records()) {
          if (candidate.user.id === record.user.id) removeRecord(candidate);
        }
        removeRememberedAccounts(account => account.id === record.user.id || account.email === record.user.email);
        publishSessionChange();
        if (sameRecord(selectedRef.current, record) || !selectedRef.current) {
          choose(null, 'login');
          clearProof();
          setEmail('');
          setExpired(null);
          setNotice(message('feedback.account-actions.your_account_was_permanently_deleted'));
        } else refreshRegistry();
      } finally {
        if (sameRecord(selectedRef.current, record)) setStepUpCode('');
      }
    });
  }

  function changeEmail(input) {
    return perform(async () => {
      const record = selectedRef.current;
      const origin = page;
      const current = () => pageRef.current === origin &&
        (record ? sameRecord(selectedRef.current, record) : !selectedRef.current);
      try {
        const {submitMailboxProof,submitEmailVerification,submitEmailAuthorization,submitEmailChange}=await import('./app/actions/account-actions.js');
        if (!current()) return;
        if (origin === 'change-email-mailbox') {
          await submitMailboxProof(record);
          if (current()) setPage('change-email-mailbox-sent');
        } else if (origin === 'change-email-verify') {
          const result = await submitEmailVerification(emailChangeLink, current);
          if (!result) return;
          forgetInvalid(result.record, 'email_changed');
          publishSessionChange();
          await verifyCandidates();
          const replacement = records().find(item => item.user.id === result.record.user.id && item.user.email === result.email);
          rememberAccount({ ...result.record.user, email: result.email }, replacement ? 'active' : 'expired', true);
          refreshRegistry();
          if (sameRecord(selectedRef.current, result.record) || !selectedRef.current) {
            setExpired(null); choose(null, 'email-changed'); setEmail(result.email); clearProof();
          }
        } else {
          let result;
          if (origin === 'change-email-authorize') {
            result = await submitEmailAuthorization(emailChangeAuthorization, input.newEmail, current);
          } else if (origin === 'change-email') {
            if (!record || !user?.hasPassword) throw new Error('password_not_set');
            result = await submitEmailChange(record, input, stepUpBody(), current);
          }
          if (result && current()) {
            setNewEmail(result.newEmail);
            cooldown(result.retryAfter || 60);
            setPage(origin === 'change-email-authorize' ? 'change-email-sent-mailbox' : 'change-email-sent');
            setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
          }
        }
      } catch (error) {
        if (error.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
        throw error;
      } finally {
        if (origin === 'change-email-authorize') setEmailChangeAuthorization(value => value === emailChangeAuthorization ? null : value);
        if (origin === 'change-email-verify') setEmailChangeLink(value => value === emailChangeLink ? null : value);
        if (current()) setStepUpCode('');
      }
    });
  }

  function changeGoogleConnection(currentPassword) {
    return perform(async () => {
      const record = selectedRef.current;
      const origin = page;
      const current = () => pageRef.current === origin && sameRecord(selectedRef.current, record);
      try {
        const {submitGoogleLink,submitGoogleUnlink}=await import('./app/actions/security-actions.js');
        if (!current()) return;
        if (origin === 'google-link') {
          if (!callback || !record) throw new Error('invalid_google_link_session');
          await submitGoogleLink(record, googleBody(callback, currentPassword), stepUpBody());
          await signInMethodChanged(record, 'google_linked');
        } else if (origin === 'unlink-google') {
          if (await submitGoogleUnlink(record, currentPassword, stepUpBody(), current)) {
            await signInMethodChanged(record, 'google_unlinked');
          }
        }
      } finally {
        if (origin === 'google-link') {
          setCallback(value => value === callback ? null : value);
          if (current()) { setStepUpCode(''); setPage('account'); }
        } else if (current()) setStepUpCode('');
      }
    });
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

  function requestReset(event) {
    event.preventDefault();
    return perform(async()=>{
      const address=email.trim().toLowerCase();
      const { authService } = await import('./services/authService.js');
      if (pageRef.current !== 'forgot') return;
      const result=await authService.forgotLink({email:address});
      if(pageRef.current==='forgot'){setEmail(address);cooldown(result.retryAfter);setPage('email-sent')}
    });
  }

  function resendResetEmail() {
    return perform(async () => {
      const address = email;
      const { authService } = await import('./services/authService.js');
      if (pageRef.current !== 'email-sent') return;
      const result = await authService.forgotLink({ email: address });
      if (pageRef.current !== 'email-sent') return;
      cooldown(result.retryAfter);
      setNotice(message('app.App.if_the_account_exists_a'));
    });
  }

  function resetPassword(password) {
    return perform(async()=>{
      const resetEmail=email;
      const {submitPasswordReset}=await import('./app/actions/auth-actions.js');
      if(pageRef.current!=='reset-link')return;
      await submitPasswordReset({email:resetEmail,resetToken,password});
      const record=selectedRef.current;
      if(record?.user.email===resetEmail)await checkSelected(record,false,true);
      await verifyCandidates();
      const saved=rememberedAccounts().find(account=>account.email===resetEmail);
      if(saved&&!records().some(item=>item.user.email===resetEmail))rememberAccount(saved,'expired');
      refreshRegistry();publishSessionChange();
      if(pageRef.current==='reset-link'){
        choose(null,'reset-success');setEmail(resetEmail);navigate('reset-success');
      }
    });
  }

  function saveProfile(input) {
    return perform(async()=>{
      const record=selectedRef.current;
      const current=()=>pageRef.current===page&&sameRecord(selectedRef.current,record);
      const {submitProfile}=await import('./app/actions/account-actions.js');
      if(!record)throw new Error('invalid_session');
      if(!current())return;
      const data=await submitProfile(record,input,current);
      if(data&&current()&&applyProfile(record,data)){
        setPage(page==='profile'?'profile':'account');
        setNotice(message('feedback.account-actions.profile_saved'));
        return data;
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
    navigate, perform, startGoogle, setEmail, addAccount, openAccountChooser, verifyCandidates,
    now, seconds, saveProfile, backToAccount, available, newEmail, changeEmail,
  };

  return (
    <main className={signedInWorkspace ? 'signed-in-app' : 'auth-app'}>
      <RuntimeBoundary key={signedInWorkspace ? 'workspace' : 'auth'}>
        {signedInWorkspace
          ? <WorkspaceRuntime scope={{ ...common, teamId, accountRead, methods, mfaStatus, afterMFADisabled, selectedRef, checkSelected, navigateWorkspace, currentTeam, setCurrentTeam, setRouteTeam, pageRef, teamIdRef, activeSessions, revokeAction, choose, clearProof, setNewEmail, changePassword, deleteAccount, session, changeGoogleConnection, routeTeam, logout, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled }}/>
          : <AuthRuntime scope={{ ...common, page: workspacePending ? 'loading' : page,
              displayPage, emailChangeAuthorization, emailChangeLink, email, staySignedIn, setStaySignedIn, signInWithPassword, fieldError, setFieldError, register, retrySelection, chooserWaiting, candidateUnavailable, candidatesPending, verifiedCandidates, continueSession, verifyFactor, setFailure, mfaLogin, registration, resendResetEmail, requestReset, resetPassword, resetValidation, setResetValidationAttempt }}/>}
      </RuntimeBoundary>
      {expired && <RuntimeBoundary><SessionExpiredDialog busy={busy} expired={expired} signOut={()=>{setExpired(null);navigate('continue')}} signIn={()=>{setEmail(expired.reason==='email_changed'?'':expired.user.email);setExpired(null);navigate('login')}}/></RuntimeBoundary>}
    </main>
  );
}

