import { formatCopy } from './core/i18n/format.js';
import { useResources, message, errorMessage } from './core/i18n/index.js';
import React, { lazy, useEffect, useRef, useState } from 'react';
import RuntimeBoundary from './components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { Button } from './components/ui/Button/index.js';
import { submitRegistration, submitLogin, submitMFA, submitPasswordReset } from './app/actions/auth-actions.js';
import { submitMailboxProof, submitEmailAuthorization, submitEmailChange, submitEmailVerification, submitPasswordChange, submitProfile, submitAccountDeletion } from './app/actions/account-actions.js';
import { submitGoogleLink, submitGoogleUnlink } from './app/actions/security-actions.js';
import { useRegistration } from './hooks/useRegistration.js';
import { useStepUp } from './hooks/useStepUp.js';
import { useAccountRead } from './hooks/useAccountRead.js';
import { useAction } from './hooks/useAction.js';
import { useCountdown } from './hooks/useCountdown.js';
import { isSessionInvalid } from './core/http/error.js';
import { sessionService } from './services/sessionService.js';
import { authService } from './services/authService.js';
import { mfaLoginChallenge } from './core/security/mfa-login.js';
import { pages, canRenderWorkspace } from './routes/pages.js';
import { writeTeamSelection } from './core/session/team-selection.js';
import AuthLayout from './layouts/AuthLayout/index.js';
import PageFrame from './layouts/PageFrame/index.js';
import ContinueAccount from './views/auth/ContinueAccount/index.js';
import { localMailbox } from './config/runtime.js';
import { protectedPages } from './routes/history.js';
import { usePage } from './routes/usePage.js';
import { useSession } from './hooks/useSession.js';
import { saveOAuthAttempt } from './core/security/auth-links.js';
import { rememberedAccounts, rememberAccount, removeRememberedAccounts } from './core/session/remembered-accounts.js';
import SignIn from './views/auth/SignIn/index.js';
import { records, removeRecord, sameRecord, sessionKey, publishSessionChange } from './core/session/session-store.js';

// Feature chunks are requested only when React renders their route.
// Keep declarations at module scope so navigating does not recreate component types.
const ActiveSessions = lazy(() => import('./views/security/ActiveSessions/index.js'));
const AuthorizedApps = lazy(() => import('./views/security/AuthorizedApps/index.js'));
const Notifications = lazy(() => import('./views/account/Notifications/index.js'));
const MFASettings = lazy(() => import('./views/security/MFASettings/index.js'));
const MFAEnrollment = lazy(() => import('./views/security/MFAEnrollment/index.js'));
const MFAManagement = lazy(() => import('./views/security/MFAManagement/index.js'));
const PersonalWorkspace = lazy(() => import('./views/workspaces/PersonalWorkspace/index.js'));
const TeamRoutes = lazy(() => import('./views/teams/TeamRoutes/index.js'));
const WorkspaceLayout = lazy(() => import('./layouts/WorkspaceLayout/index.js'));
const MFALogin = lazy(() => import('./views/auth/MFALogin/index.js'));
const SessionExpiredDialog = lazy(() => import('./views/security/components/SessionExpiredDialog/index.js'));
const AccountSettings = lazy(() => import('./views/account/AccountSettings/index.js'));
const SignUp = lazy(() => import('./views/auth/SignUp/index.js'));
const Profile = lazy(() => import('./views/account/Profile/index.js'));
const ChangePassword = lazy(() => import('./views/account/ChangePassword/index.js'));
const DeleteAccount = lazy(() => import('./views/account/DeleteAccount/index.js'));
const ChangeEmail = lazy(() => import('./views/account/ChangeEmail/index.js'));
const GoogleConnection = lazy(() => import('./views/security/GoogleConnection/index.js'));
const ForgotPassword = lazy(() => import('./views/auth/ForgotPassword/index.js'));
const ResetPassword = lazy(() => import('./views/auth/ResetPassword/index.js'));
const RegistrationCode = lazy(() => import('./views/auth/RegistrationCode/index.js'));
const StepUpFields = lazy(() => import('./views/security/components/StepUpFields/index.js'));

export default function App({ runtime }) {
  const resources=useResources(),copy=resources.app.App;
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord, requestedPage, requestedTeamId, initialPage, sessionRuntime } = runtime;
  const { page, teamId, pageRef, teamIdRef, setPage, onBack } = usePage(initialPage);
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
        const next = data.onboardingCompleted ? restorePage.current : 'onboarding';
        restorePage.current = 'account';
        const id=restoreTeamId.current;restoreTeamId.current=null;
        setPage(next, true,id);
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
    authService.validateResetLink({email:initialResetLink.email,resetToken:initialResetLink.token},{signal:controller.signal})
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
        try { await acceptPrimaryLogin(await authService.googleComplete(googleBody(initialCallback)), initialCallback.browserToken); }
        finally { setCallback(null); }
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
    let record;
    try { record = await sessionRuntime.accept(data); }
    catch (err) { choose(null, 'continue'); throw err; }
    clearProof();
    setStaySignedIn(false);
    setExpired(null);
    choose(record);
    publishSessionChange();
    setNotice('');
  }

  async function continueSession(record) {
    const result = await sessionRuntime.inspect(record, { fresh: true });
    if (result.kind === 'unavailable') throw result.error;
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
    choose(record);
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
    page, pageRef, selection, selectedRef,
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
            setPage('change-email-sent');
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
      const {data,browserToken}=await submitLogin({email,password,staySignedIn});
      await acceptPrimaryLogin(data,browserToken);
    });
  }

  function verifyFactor(input) {
    return perform(async()=>{
      try {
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
      const result=await authService.forgotLink({email:address});
      if(pageRef.current==='forgot'){setEmail(address);cooldown(result.retryAfter);setPage('email-sent')}
    });
  }

  function resetPassword(password) {
    return perform(async()=>{
      const resetEmail=email;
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
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp} mfaFactor={stepUpFactor} mfaCode={stepUpCode} setMFAFactor={setStepUpFactor} setMFACode={setStepUpCode} busy={busy} failed={stepUpFailed} retry={retryStepUp}/> : null;
  const chooserWaiting=page==='continue'&&!verifiedCandidates.length;
  const displayPage=chooserWaiting?'loading':page;
  const signInLinks=page==='login'?<>
    <Button variant="link" disabled={busy} onClick={()=>navigate('register')}>{resources.auth.SignIn.create_account}</Button>
    {verifiedCandidates.length>0&&<Button variant="link" disabled={busy} onClick={openAccountChooser}>{resources.auth.SignIn.backToAccounts}</Button>}
  </>:null;
  const pageContent = (
    <PageFrame after={signInLinks} page={displayPage} signedInWorkspace={signedInWorkspace} notice={notice} failure={failure||accountRead.failure} connection={connection} selection={selection}>
      <RuntimeBoundary key={JSON.stringify([page,teamId,selectionKey])}>
          {page === 'login' ? (
            <SignIn busy={busy} failure={failure} email={email} onEmailChange={e=>setEmail(e.target.value)}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} signInWithPassword={signInWithPassword}
              forgot={()=>navigate('forgot')} google={()=>perform(()=>startGoogle('login'))}/>
          ) : page === 'register' ? (
            <SignUp busy={busy} fieldError={fieldError} email={email} onEmailChange={e=>{setEmail(e.target.value);if(fieldError==='email_already_exists')setFieldError('')}}
              clearUsernameError={()=>{if(fieldError!=='email_already_exists')setFieldError('')}}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} register={register} signIn={()=>navigate('login')} google={()=>perform(()=>startGoogle('login'))}/>
          ) : page === 'loading' ? (
            <div className="stack"><p>{copy.checking_account_information}</p><Button variant="secondary" disabled={busy} onClick={retrySelection}>{copy.retry}</Button><Button variant="link" disabled={busy} onClick={openAccountChooser}>{copy.switch_account}</Button></div>
          ) : page === 'authorized-apps' ? (
            <AuthorizedApps methods={methods} busy={busy} loading={accountRead.loading} refresh={accountRead.refresh}
              link={() => perform(() => startGoogle('link'))} unlink={() => navigate('unlink-google')}
              password={configured => { if (configured) navigate('change-password'); else { navigate('forgot'); setEmail(user?.email || selection?.user.email || ''); } }}
              />
          ) : page === 'mfa-settings' ? (
            <MFASettings status={mfaStatus} busy={busy} loading={accountRead.loading} refresh={accountRead.refresh}
              enroll={() => { if (mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled && selection) navigate('mfa-enrollment'); }}
              regenerate={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-regenerate'); }}
              disable={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-disable'); }}
              back={() => { navigate('account'); }} />
          ) : page === 'mfa-enrollment' && selection ? (
            <MFAEnrollment key={selectionKey} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} now={now} perform={perform}
              activated={() => { publishSessionChange(); void verifyCandidates(); }}
              back={() => { navigate('mfa-settings'); }} />
          ) : ['mfa-regenerate','mfa-disable'].includes(page) && selection ? (
            <MFAManagement key={selectionKey+':'+page} sessionId={selection.id} action={page === 'mfa-disable' ? 'disable' : 'regenerate'}
              email={user?.email || selection.user.email} busy={busy} perform={perform}
              regenerated={() => { publishSessionChange(); void verifyCandidates(); }}
              disabled={() => afterMFADisabled(selection)}
              back={() => { navigate('mfa-settings'); }} />
          ) : page === 'notifications' && selection && user ? (
            <Notifications key={selectionKey} sessionId={selection.id} busy={busy} perform={perform}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}/>
          ) : pages[page]?.feature==='teams' && selection && user ? (
            <TeamRoutes key={JSON.stringify([selectionKey,page,teamId])} page={page} teamId={teamId} sessionId={selection.id} busy={busy} perform={perform} navigate={navigateWorkspace}
              currentTeam={currentTeam} setCurrentTeam={team=>{if(!sameRecord(selectedRef.current,selection))return;setCurrentTeam(team);writeTeamSelection(selection.id,team?.id)}}
              setRouteTeam={team=>{if(sameRecord(selectedRef.current,selection)&&pageRef.current===page&&teamIdRef.current===teamId)setRouteTeam(team)}}
              onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}
              signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}}/>
          ) : page === 'personal-workspace' && selection ? (
            <PersonalWorkspace key={selectionKey} sessionId={selection.id} busy={busy} perform={perform} back={()=>navigate('workspaces')}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
          ) : page === 'sessions' ? (
            <ActiveSessions key={selectionKey} sessions={activeSessions} busy={busy} loading={accountRead.loading} refresh={accountRead.refresh}
              revoke={id => revokeAction('one',id)} revokeOthers={() => revokeAction('others')} revokeAll={() => revokeAction('all')}
              />
          ) : page === 'continue' ? (
            chooserWaiting ? <div className="stack">
              {candidateUnavailable&&!candidatesPending?<><p role="alert">{copy.the_request_could_not_be}</p><Button disabled={busy} onClick={()=>perform(()=>verifyCandidates())}>{copy.retrySessionCheck}</Button></>:<p role="status">{copy.checkingSessions}</p>}
              <Button variant="link" disabled={busy} onClick={addAccount}>{copy.return_to_sign_in}</Button>
            </div> : <ContinueAccount available={verifiedCandidates} busy={busy} select={record=>perform(()=>continueSession(record))} addAccount={addAccount}/>
          ) : page === 'mfa-login' ? (
            <MFALogin verifyFactor={verifyFactor} clearFailure={()=>setFailure('')} busy={busy} mfaLogin={mfaLogin} now={now} navigate={navigate}/>
          ) : page === 'register-link' ? (
            <div className="stack"><p>{email}</p><Button type="button" disabled={busy} onClick={()=>registration.verifyLink(email)}>{copy.verify_email}</Button><small>{copy.if_you_opened_this_link}</small><Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
          ) : page === 'register-verified' ? (
            <div className="stack"><p role="status">{copy.emailVerified}</p><Button type="button" disabled={busy} onClick={() => { navigate('login'); }}>{copy.continue_to_sign_in}</Button></div>
          ) : page === 'email-sent' ? (
            <div className="stack"><p>{copy.a_password_reset_email_has}<strong>{email}</strong>{copy.resetIfAccountExists}</p>{localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit}</a>}<Button type="button" disabled={busy || seconds > 0} onClick={() => perform(async () => { const result=await authService.forgotLink({email}); if(pageRef.current!=='email-sent')return; cooldown(result.retryAfter); setNotice(message('app.App.if_the_account_exists_a')); })}>{seconds ? formatCopy(copy.resendEmailCountdown,{seconds}) : copy.resendEmail}</Button><Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
          ) : page === 'change-email-mailbox-sent' ? (
            <div className="stack"><p>{copy.open_the_security_link_in}</p><Button type="button" variant="link" disabled={busy} onClick={() => navigate('account')}>{copy.return_to_account}</Button></div>
          ) : page === 'change-email-sent' ? (
            <div className="stack"><p>{copy.we_sent_a_verification_link}<strong>{newEmail}</strong>{copy.it_expires_within_10_minutes}</p><p>{copy.your_current_email_remains_unchanged}</p><Button type="button" disabled={busy || seconds>0} onClick={() => { const address = newEmail; if (!selectedRef.current) { choose(null, 'continue'); clearProof(); } else { navigate(user?.hasPassword ? 'change-email' : 'change-email-mailbox'); setNewEmail(address); } }}>{seconds>0 ? formatCopy(copy.requestLinkCountdown,{seconds}) : copy.requestNewLink}</Button><Button type="button" variant="link" disabled={busy} onClick={() => selectedRef.current ? navigate('account') : choose(null, 'continue')}>{copy.return_to_account}</Button></div>
          ) : page === 'reset-success' || page === 'password-changed' || page === 'email-changed' || page === 'google-linked' || page === 'google-unlinked' ? (
            <div className="stack"><Button type="button" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
          ) : page === 'account' && user && selection ? (
            <AccountSettings key={selectionKey+':'+user.email} user={user} sessionId={selection.id} busy={busy}
              changeEmail={address=>{navigate(user.hasPassword?'change-email':'change-email-mailbox');if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate('change-password');else{navigate('forgot');setEmail(user.email)}}}
              securitySettings={()=>{navigate('mfa-settings')}}
              perform={perform} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} deleteAccount={()=>navigate('delete-account')} viewTeams={()=>navigate('workspaces')}
              onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
          ) : (page === 'profile' || page === 'onboarding') && profile && selection ? (
            <Profile key={page+':'+selectionKey} page={page} profile={profile} busy={busy} saveProfile={saveProfile}/>
          ) : page === 'forgot' ? (
            <ForgotPassword email={email} setEmail={setEmail} busy={busy} submit={requestReset} back={backToAccount}/>
          ) : page === 'reset-link' ? (
            <ResetPassword validation={resetValidation} retry={()=>{setFailure('');setResetValidationAttempt(value=>value+1)}} busy={busy} resetPassword={resetPassword} back={backToAccount} forgot={()=>navigate('forgot')}/>
          ) : page === 'register-code' ? (
            <RegistrationCode challenge={registration.challenge} now={now} code={registration.code} setCode={registration.setCode} busy={busy} seconds={seconds} submit={event=>{event.preventDefault();void perform(registration.submitCode)}} checkRegistration={registration.check} resend={registration.resend} startOver={()=>{setEmail(registration.challenge?.email || '');navigate('register')}}/>
          ) : page === 'change-password' ? (
            <ChangePassword key={selectionKey} user={user} busy={busy}
               changePassword={changePassword} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : page === 'delete-account' ? (
            <DeleteAccount key={selectionKey} user={user} busy={busy}
               deleteAccount={deleteAccount} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               workspaces={()=>navigate('workspaces')} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : ['change-email','change-email-mailbox','change-email-authorize','change-email-verify'].includes(page) ? (
            <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} emailChangeAuthorization={emailChangeAuthorization} emailChangeLink={emailChangeLink} available={available} busy={busy} changeEmail={changeEmail} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : ['google-link','unlink-google'].includes(page) ? (
            <GoogleConnection key={page+':'+selectionKey} page={page} user={user} selection={selection} busy={busy} session={session} changeConnection={changeGoogleConnection} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : (
            <div className="stack"><Button type="button" variant="secondary" disabled={busy} onClick={backToAccount}>{copy.return_to_bdspro}</Button></div>
          )}
      </RuntimeBoundary>
    </PageFrame>
  );
  return (
    <main className={signedInWorkspace?'signed-in-app':'auth-app'}>
      {signedInWorkspace ? <WorkspaceLayout page={page} teamId={teamId} routeTeam={routeTeam?.id===teamId?routeTeam:null} currentTeam={currentTeam} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigateWorkspace}
        logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>{pageContent}</WorkspaceLayout> : <AuthLayout page={displayPage} blocked={Boolean(expired)}>{pageContent}</AuthLayout>}
      {expired && <SessionExpiredDialog busy={busy} expired={expired} signOut={()=>{setExpired(null);navigate('continue')}} signIn={()=>{setEmail(expired.reason==='email_changed'?'':expired.user.email);setExpired(null);navigate('login')}}/>}
    </main>
  );
}

