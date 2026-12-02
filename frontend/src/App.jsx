import React, { useEffect, useRef, useState } from 'react';
import {Button, Input} from './components/ui/index.jsx';
import { submitRegistration, submitLogin, submitMFA, submitForgotPassword, submitRegistrationCode, submitPasswordReset } from './app/actions/auth-actions.js';
import { submitMailboxProof, submitEmailAuthorization, submitEmailChange, submitEmailVerification, submitPasswordChange, submitProfile, submitAccountDeletion } from './app/actions/account-actions.js';
import { submitGoogleLink, submitGoogleUnlink } from './app/actions/security-actions.js';
import { useAction } from './hooks/useAction.js';
import { useCountdown } from './hooks/useCountdown.js';
import { useHealth } from './hooks/useHealth.js';
import { isSessionInvalid } from './core/http/error.js';
import { sessionService } from './services/sessionService.js';
import { accountService } from './services/accountService.js';
import { authService } from './services/authService.js';
import { mfaService } from './services/mfaService.js';
import { mfaLoginChallenge } from './core/security/mfa-login.js';
import ActiveSessions from './views/security/ActiveSessions.jsx';
import SignInMethods from './views/security/SignInMethods.jsx';
import MFASettings from './views/security/MFASettings.jsx';
import MFAEnrollment from './views/security/MFAEnrollment.jsx';
import MFAManagement from './views/security/MFAManagement.jsx';
import Workspaces from './views/workspaces/Workspaces.jsx';
import AccountData from './views/account/AccountData.jsx';
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import { localMailbox } from './config/runtime.js';
import { errors, sessionReasons } from './config/messages.js';
import { protectedPages } from './routes/history.js';
import { usePage } from './routes/usePage.js';
import { useSession } from './hooks/useSession.js';
import { pageTitles, simplePages, canRenderWorkspace } from './routes/pages.js';
import { saveOAuthAttempt } from './core/security/auth-links.js';
import { pendingRegistration, savePendingRegistration } from './core/security/registration-proof.js';
import { rememberedAccounts, removeRememberedAccounts } from './core/session/remembered-accounts.js';
import AccountSettings from './views/account/AccountSettings.jsx';
import SignIn from './views/auth/SignIn.jsx';
import SignUp from './views/auth/SignUp.jsx';
import Profile from './views/account/Profile.jsx';
import ChangePassword from './views/account/ChangePassword.jsx';
import DeleteAccount from './views/account/DeleteAccount.jsx';
import ChangeEmail from './views/account/ChangeEmail.jsx';
import GoogleConnection from './views/security/GoogleConnection.jsx';
import ForgotPassword from './views/auth/ForgotPassword.jsx';
import ResetPassword from './views/auth/ResetPassword.jsx';
import RegistrationCode from './views/auth/RegistrationCode.jsx';
import StepUpFields from './views/security/components/StepUpFields.jsx';
import { records, sameRecord, matchesSession, publishSessionChange } from './core/session/session-store.js';

export default function App({ runtime }) {
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord, requestedPage, sessionRuntime } = runtime;
  const initialPage = initialEmailChangeAuthorization ? 'change-email-authorize' : initialEmailChangeLink ? 'change-email-verify' : initialRegistrationLink ? 'register-link' : initialResetLink ? 'reset-link' : initialCallback?.intent === 'link' && initialRecord ? 'google-link' : initialCallback?.from === 'register' ? 'register' : initialRecord ? 'loading' : requestedPage && !protectedPages.includes(requestedPage) ? requestedPage : rememberedAccounts().length || records().length ? 'continue' : 'login';
  const { page, pageRef, setPage, onBack } = usePage(initialPage);
  const restorePage = useRef(initialRecord && protectedPages.includes(requestedPage) ? requestedPage : 'account');
  const [activeSessions, setActiveSessions] = useState(null);
  const [methods, setMethods] = useState(null);
  const [mfaStatus, setMFAStatus] = useState(null);
  const [stepUp, setStepUp] = useState(null);
  const [expired, setExpired] = useState(null);
  const [email, setEmail] = useState(initialRegistrationLink?.email || initialResetLink?.email || '');
  const [displayName, setDisplayName] = useState('');
  const [deleteEmail,setDeleteEmail]=useState('');
  const [deleteConfirmed,setDeleteConfirmed]=useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [emailChangeLink, setEmailChangeLink] = useState(initialEmailChangeLink);
  const [emailChangeAuthorization, setEmailChangeAuthorization] = useState(initialEmailChangeAuthorization);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(initialCallback?.from === 'register');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [mfaLogin, setMFALogin] = useState(null);
  const [mfaFactor, setMFAFactor] = useState('totp');
  const [mfaCode, setMFACode] = useState('');
  const [registrationLinkToken, setRegistrationLinkToken] = useState(initialRegistrationLink?.token || '');
  const [resetToken, setResetToken] = useState(initialResetLink?.token || '');
  const [linkValid, setLinkValid] = useState(false);
  const [occupation, setOccupation] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [callback, setCallback] = useState(initialCallback);
  const [notice, setNotice] = useState(initialCallback?.error || (initialCallback?.intent === 'link' && !initialRecord ? 'The linking session is missing. Sign in and retry linking.' : legacyDiscarded ? 'Session storage was upgraded. Please sign in again.' : ''));
  const [failure, setFailure] = useState('');
  const { now, seconds, cooldown, clearCountdown } = useCountdown();
  const health = useHealth();
  const { selection, selectedRef, session, user, available, remembered, connection,
    choose, applyProfile, forgetInvalid, expire, checkSelected, verifyCandidates, refreshRegistry, retrySelection } = useSession({
    initialRecord, sessionRuntime, page, pageRef,
    onProfile: data => {
      setDisplayName(data.user.displayName || '');
      setUsername(data.user.username || '');
      setOccupation(data.occupation || '');
    },
    onSelect: nextPage => {
      setMFALogin(null); setMFACode(''); setMFAFactor('totp');
      setDisplayName(''); setUsername(''); setOccupation('');
      setActiveSessions(null); setMethods(null); setMFAStatus(null); setStepUp(null);
      setPage(nextPage);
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
        setPage(next, true);
      }
    },
    onFailure: setFailure,
  });


  const { busy, inFlight, perform } = useAction({
    capture: () => selectedRef.current,
    onStart: () => { setFailure(''); setFieldError(''); setNotice(''); },
    onError: async (err, requestSelection) => {
      if (err.retryAfter) cooldown(err.retryAfter);
      if (isSessionInvalid(err) && requestSelection) {
        const status = await checkSelected(requestSelection, pageRef.current !== 'google-link');
        if (status && sameRecord(selectedRef.current, requestSelection)) setFailure('The request could not be authenticated. Please retry.');
        return;
      }
      // A late error from a different account must not mutate this account's UI.
      if (requestSelection && selectedRef.current && !sameRecord(selectedRef.current, requestSelection)) return;
      if (err.message === 'email_already_exists') { setFieldError('email_already_exists'); return; }
      setFailure((errors[err.message] || err.message || 'Không kết nối được backend.') +
        (err.status ? ' (' + err.status + ')' : ''));
    },
  });

  useEffect(() => {
    if (!initialResetLink) return;
    perform(async () => {
      await authService.validateResetLink({ email: initialResetLink.email, resetToken: initialResetLink.token });
      setLinkValid(true);
    });
  }, []);

  useEffect(() => {
    if (initialRegistrationLink) void verifyRegistrationLink();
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
    setFailure(errors.invalid_or_expired_mfa_proof);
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
    try {
      const result = await sessionService.session(record.id);
      if (!matchesSession(record, result.session)) { expire(record); return; }
      clearProof();
      setExpired(null);
      choose(record);
    } catch (err) {
      if (isSessionInvalid(err)) {
        forgetInvalid(record, err.body?.reason);
        setEmail(record.user.email);
        navigate('login');
        setNotice('Session expired. Sign in again.');
        return;
      }
      throw err;
    }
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

  useEffect(() => {
    if (page === 'mfa-settings' && selection) void perform(loadMFAStatus);
  }, [page, selection]);

  useEffect(() => {
    if (!selection || !user) return;
    if (page === 'sessions') { setActiveSessions(null); void perform(loadSessions); }
    if (page === 'sign-in-methods') { setMethods(null); void perform(loadMethods); }
  }, [page, selection?.id, user?.id]);

  const sensitivePage = ['change-email','change-password','google-link','unlink-google','delete-account'].includes(page);
  const stepUpReady = sensitivePage && stepUp?.page === page && stepUp?.sessionId === selection?.id;
  useEffect(() => {
    setStepUp(null);
    setMFACode(''); setMFAFactor('totp');
    if (!sensitivePage || !selection) return;
    const record = selection;
    let active = true;
    mfaService.mfaStatus(record.id).then(data => {
      if (!active || !sameRecord(selectedRef.current,record)) return;
      setStepUp({page,sessionId:record.id,enabled:data.enabled});
    }).catch(err => {
      if (active && sameRecord(selectedRef.current,record)) setFailure('Cannot determine MFA status. Return to Account and retry.');
    });
    return () => { active = false; };
  }, [page, selection?.id]);

  function stepUpBody() {
    if (!stepUpReady) throw new Error('mfa_status_unavailable');
    return stepUp.enabled ? {factor:mfaFactor,code:mfaCode} : {};
  }

  async function loadMFAStatus() {
    const record = selectedRef.current;
    setMFAStatus(null);
    if (!record) throw new Error('invalid_session');
    const data = await mfaService.mfaStatus(record.id);
    if (!sameRecord(selectedRef.current, record) || pageRef.current !== 'mfa-settings') return;
    setMFAStatus(data);
  }

  function afterMFADisabled(sessionId) {
    const record = selectedRef.current;
    if (!record || record.id !== sessionId) return;
    // Only a confirmed disable response reaches this callback. Do not
    // remove other users' local records; server revocation remains authoritative.
    for (const candidate of records()) {
      if (candidate.user.id === record.user.id) forgetInvalid(candidate, 'logout_all');
    }
    choose(null, 'login');
    clearProof();
    setEmail(record.user.email);
    setExpired(null);
    setNotice('Two-factor authentication was disabled. Sign in again.');
    publishSessionChange();
  }

  async function loadMethods() {
    const record = selectedRef.current;
    if (!record) return;
    const data = await accountService.signInMethods(record.id);
    if (sameRecord(selectedRef.current, record)) setMethods(data);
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

  async function loadSessions() {
    const record = selectedRef.current;
    if (!record) return;
    const data = await sessionService.sessions(record.id);
    if (sameRecord(selectedRef.current, record)) setActiveSessions(data.sessions);
  }

  async function revokeAction(action, id) {
    const record = selectedRef.current;
    if (!record) return;
    if (!window.confirm(action === 'all' ? 'Sign out of every session for this account?' :
        action === 'others' ? 'Revoke all other sessions?' : 'Revoke this session?')) return;
    await perform(async () => {
      if (action === 'all') await sessionService.revokeAll(record.id);
      else if (action === 'others') await sessionService.revokeOthers(record.id);
      else await sessionService.revokeSession(id, record.id);
      publishSessionChange();
      await verifyCandidates();
      if (action === 'all') {
        forgetInvalid(record, 'logout_all');
        if (sameRecord(selectedRef.current, record)) choose(null, 'continue');
        setNotice('Signed out everywhere.');
      } else {
        await loadSessions();
        setNotice('Session revoked.');
      }
    });
  }
  function clearProof() {
    setDeleteEmail(''); setDeleteConfirmed(false);
    setMFALogin(null); setMFACode(''); setMFAFactor('totp');
    setRegistrationLinkToken(''); setChallenge(null); setResetToken(''); setPassword(''); setCurrentPassword(''); setConfirmPassword(''); setNewEmail(''); setEmailChangeLink(null); setEmailChangeAuthorization(null); setSignOutOthers(true); setShowPassword(false); setCode(''); clearCountdown();
  }
  function navigate(next) {
    clearProof(); setFieldError(''); setFailure(''); setNotice(''); setPage(next);
    setStaySignedIn(next === 'register');
    if (next === 'forgot' && !email.includes('@')) setEmail('');
  }
  const proof = () => ({ email: challenge.email, browserToken: challenge.browserToken });
  function googleBody(c, currentPassword) {
    return { code: c.code, state: c.state, browserToken: c.browserToken,
      ...(currentPassword === undefined ? {} : { password: currentPassword }) };
  }
  async function startGoogle(intent) {
    const data = await authService.googleStart(intent, intent === 'link' ? session : undefined, intent === 'login' && staySignedIn);
    const url = new URL(data.authorizationUrl);
    if (url.origin !== 'https://accounts.google.com' || !url.searchParams.get('state')) {
      throw new Error('Google authorization URL không hợp lệ.');
    }
    saveOAuthAttempt({
      intent, browserToken: data.browserToken, state: url.searchParams.get('state'), startedAt: Date.now(),
      staySignedIn: intent === 'login' && staySignedIn, from: page,
    });
    location.assign(url.href);
  }
  function updateRegistrationTiming(data,pending) {
    const expiresAt=Date.parse(data?.expiresAt),until=Date.parse(data?.resendUntil);
    if (!Number.isFinite(expiresAt)||!Number.isFinite(until)||expiresAt>until) throw new Error('unexpected_response');
    const next={email:pending.email,browserToken:pending.browserToken,expiresAt,until};
    savePendingRegistration(next)
    setChallenge(next);
    cooldown(Number.isFinite(data.retryAfter)?Math.max(0,data.retryAfter):60);
  }
  function beginRegistration(data, address) {
    if(typeof data?.browserToken!=='string'||!data.browserToken)throw new Error('unexpected_response');
    updateRegistrationTiming(data,{email:address,browserToken:data.browserToken});
    setCode(''); setPassword('');
    setPage('register-code');
    setNotice('Check your inbox for the verification code.');
  }
  function finishRegistration(address) {
    setEmail(address);
    setCode('');
    setRegistrationLinkToken('');
    setPage('register-verified');
    setNotice('Your account has been successfully verified.');
  }
  async function checkRegistration() {
    await perform(async () => {
      if (!challenge) throw new Error('invalid_challenge');
      const result = await authService.registrationStatus(proof());
      if (result.status === 'account_verified') finishRegistration(challenge.email);
      else {
        updateRegistrationTiming(result,challenge);
        if (result.status === 'verification_expired') setNotice('The verification code and link have expired. Request a new verification email.');
        else setNotice('Your account is not verified yet. Enter the latest code or open the verification link.');
      }
    });
  }
  async function verifyRegistrationLink() {
    await perform(async () => {
      const pending = pendingRegistration(email);
      if (!pending || !registrationLinkToken) throw new Error('invalid_or_expired_verification_link');
      const payload = { email: pending.email, browserToken: pending.browserToken };
      // A previously completed attempt can show the same success page,
      // but the old link is never consumed again and never issues a session.
      const status = await authService.registrationStatus(payload);
      if (status.status !== 'account_verified') {
        await authService.verifyRegistrationLink({ ...payload, linkToken: registrationLinkToken });
      }
      finishRegistration(pending.email);
    });
  }
  async function submit(event) {
    event.preventDefault();
    await perform(async () => {
      const address = email.trim().toLowerCase();
      switch (page) {
      case 'register': return submitRegistration({ username,address,password,beginRegistration });
      case 'login': return submitLogin({ email,password,staySignedIn,acceptPrimaryLogin });
      case 'mfa-login': return submitMFA({ mfaLogin,navigate,mfaFactor,mfaCode,clearProof,acceptSession,setMFACode });
      case 'forgot': return submitForgotPassword({ address,setEmail,cooldown,setPage });
      case 'change-email-mailbox': return submitMailboxProof({ selectedRef,setPage });
      case 'change-email-authorize': return submitEmailAuthorization({ emailChangeAuthorization,newEmail,setNewEmail,cooldown,setPage,setNotice,setEmailChangeAuthorization });
      case 'change-email': return submitEmailChange({ selectedRef,user,currentPassword,stepUpBody,newEmail,setNewEmail,cooldown,setPage,setNotice,setCurrentPassword,setMFACode });
      case 'change-email-verify': return submitEmailVerification({ emailChangeLink,forgetInvalid,verifyCandidates,refreshRegistry,selectedRef,setExpired,choose,setEmail,clearProof,setEmailChangeLink });
      case 'change-password': return submitPasswordChange({ selectedRef,user,password,confirmPassword,currentPassword,stepUpBody,setCurrentPassword,signOutOthers,forgetInvalid,verifyCandidates,setExpired,choose,setEmail,clearProof,setPassword,setConfirmPassword,setMFACode });
      case 'profile':
      case 'onboarding': return submitProfile({ selectedRef,displayName,occupation,username,applyProfile,setPage,page,setNotice });
      case 'register-code': return submitRegistrationCode({ proof,code,finishRegistration,challenge });
      case 'reset-link': return submitPasswordReset({ email,resetToken,password,selectedRef,checkSelected,verifyCandidates,refreshRegistry,choose,setEmail,navigate });
      case 'google-link': return submitGoogleLink({ selectedRef,callback,stepUpBody,googleBody,password,signInMethodChanged,setCallback,setPassword,setMFACode,setPage });
      case 'delete-account': return submitAccountDeletion({ selectedRef,user,deleteConfirmed,deleteEmail,currentPassword,stepUpBody,choose,clearProof,setEmail,setExpired,setNotice,refreshRegistry,setCurrentPassword,setMFACode });
      case 'unlink-google': return submitGoogleUnlink({ selectedRef,currentPassword,stepUpBody,signInMethodChanged,setCurrentPassword,setMFACode });
      default: break;
      }
    });
  }
  async function resend() {
    await perform(async () => {
      if (seconds > 0 || !challenge) return;
      try {
        const result = await authService.resendRegistration(proof());
        updateRegistrationTiming(result,challenge);
        setCode(''); setNotice('A new verification code has been sent. Use the latest email.');
      } catch (err) {
        if (err.status === 429 || err.status === 503) cooldown(err.retryAfter || 60);
        if (err.status === 503) {
          setCode('');
          if(err.body?.expiresAt&&err.body?.resendUntil)updateRegistrationTiming(err.body,challenge);
        }
        throw err;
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
      if (sameRecord(selectedRef.current, record)) choose(null, 'continue');
      clearProof();
      setNotice('Đã đăng xuất.');
    });
  }

  const [title, subtitle] = pageTitles[page];
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  const simplePage = simplePages.includes(page);

  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = canRenderWorkspace(page, selection, user);
  function navigateWorkspace(next) {
    if(next===page)return;
    if(next==='profile'){
      setDisplayName(user?.displayName||'');setUsername(user?.username||'');
    }
    navigate(next);
  }
  // Back/forward is an ordinary navigation. Never restore a transient proof.
  onBack.current = next => {
    if (inFlight.current || expired) { setPage(pageRef.current, true); return; }
    if (next && protectedPages.includes(next)) {
      if (!selectedRef.current || !user) { setPage('login', true); return; }
      if (pageRef.current !== next) navigateWorkspace(next);
      return;
    }
    if (next) {
      if (selectedRef.current && next !== 'forgot') choose(null, next);
      navigate(next);
    } else {
      if (selectedRef.current && user) navigateWorkspace('account');
      else navigate('login');
    }
  };
  const backToAccount = () => navigate(session && user ? 'account' : 'login');
  const stepUpDisabled = sensitivePage && (!stepUpReady || (stepUp.enabled && (mfaFactor === 'totp' ? mfaCode.length !== 6 : ![26,32].includes(mfaCode.length))));
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp} mfaFactor={mfaFactor} mfaCode={mfaCode} setMFAFactor={setMFAFactor} setMFACode={setMFACode} busy={busy}/> : null;
  const pageContent = (
        <div className={signedInWorkspace ? 'workspace-page' : simplePage ? 'auth-card signup-card' : page === 'onboarding' ? 'auth-card onboarding-card' : 'auth-card'}>
          {!signedInWorkspace && !simplePage && page !== 'onboarding' && <p className="eyebrow">BDSPro Identity</p>}
          <h2>{title}</h2>{subtitle && <p className="subtitle">{subtitle}</p>}
          {notice && <div className="notice" role="status">{notice}</div>}
          {failure && <div className="error" role="alert">{failure}</div>}
          {connection === 'unavailable' && selection && <div className="error" role="status">Cannot verify session right now. Check your connection. This is not a sign-out.</div>}
          {page === 'login' ? (
            <SignIn busy={busy} failure={failure} fieldError={fieldError} email={email} onEmailChange={e=>{setEmail(e.target.value);setFieldError('')}} password={password} onPasswordChange={e=>setPassword(e.target.value)}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} submit={submit}
              signIn={()=>navigate('login')} signUp={()=>navigate('register')} forgot={()=>navigate('forgot')} chooseAccount={openAccountChooser} google={()=>perform(()=>startGoogle('login'))}/>
          ) : page === 'register' ? (
            <SignUp busy={busy} fieldError={fieldError} email={email} onEmailChange={e=>{setEmail(e.target.value);setFieldError('')}} username={username} onUsernameChange={e=>setUsername(e.target.value)}
              password={password} onPasswordChange={e=>setPassword(e.target.value)} showPassword={showPassword} togglePassword={()=>setShowPassword(value=>!value)}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} submit={submit} signIn={()=>navigate('login')} google={()=>perform(()=>startGoogle('login'))}/>
          ) : page === 'loading' ? (
            <div className="stack"><p>Checking account information…</p><Button variant="secondary" disabled={busy} onClick={retrySelection}>Retry</Button><Button variant="link" disabled={busy} onClick={openAccountChooser}>Switch account</Button></div>
          ) : page === 'sign-in-methods' ? (
            <SignInMethods methods={methods} busy={busy} refresh={() => perform(loadMethods)}
              link={() => perform(() => startGoogle('link'))} unlink={() => navigate('unlink-google')}
              password={configured => { if (configured) navigate('change-password'); else { navigate('forgot'); setEmail(user?.email || selection?.user.email || ''); } }}
              back={() => navigate('account')} />
          ) : page === 'mfa-settings' ? (
            <MFASettings status={mfaStatus} busy={busy} refresh={() => perform(loadMFAStatus)}
              enroll={() => { if (mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled && selection) navigate('mfa-enrollment'); }}
              regenerate={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-regenerate'); }}
              disable={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-disable'); }}
              back={() => { setMFAStatus(null); navigate('account'); }} />
          ) : page === 'mfa-enrollment' && selection ? (
            <MFAEnrollment key={selection.id} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} now={now} perform={perform}
              activated={() => { setMFAStatus(null); publishSessionChange(); void verifyCandidates(); }}
              back={() => { setMFAStatus(null); navigate('mfa-settings'); }} />
          ) : ['mfa-regenerate','mfa-disable'].includes(page) && selection ? (
            <MFAManagement key={selection.id+':'+page} sessionId={selection.id} action={page === 'mfa-disable' ? 'disable' : 'regenerate'}
              email={user?.email || selection.user.email} busy={busy} perform={perform}
              regenerated={() => { setMFAStatus(null); publishSessionChange(); void verifyCandidates(); }}
              disabled={() => afterMFADisabled(selection.id)}
              back={() => { setMFAStatus(null); navigate('mfa-settings'); }} />
          ) : page === 'account-data' && selection ? (
            <AccountData key={selection.id} sessionId={selection.id} busy={busy} perform={perform} back={()=>navigate('account')} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} />
          ) : page === 'workspaces' && selection ? (
            <Workspaces key={selection.id} sessionId={selection.id} busy={busy} perform={perform} back={()=>navigate('account')} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} />
          ) : page === 'sessions' ? (
            <ActiveSessions sessions={activeSessions} busy={busy} refresh={() => perform(loadSessions)}
              revoke={id => revokeAction('one',id)} revokeOthers={() => revokeAction('others')} revokeAll={() => revokeAction('all')}
              back={() => navigate('account')} />
          ) : page === 'continue' ? (
            <div className="stack">
              {available.map(record => <div className="remembered-row" key={record.id}>
                <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => perform(() => continueSession(record))}>{record.user.displayName || record.user.email}<small>{record.user.email}</small><small>Continue session #{record.id} — verified on selection</small></Button>
              </div>)}
              {remembered.filter(account => !available.some(record => record.user.email === account.email)).map(account => <div className="remembered-row" key={account.email}>
                <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => { setEmail(account.email); navigate('login'); }}>{account.email}<small>{account.status === 'expired' ? 'Session expired' : account.status === 'signed_out' ? 'Signed out' : 'Sign in to continue'}</small></Button>
                <Button type="button" variant="link" disabled={busy} aria-label={'Forget ' + account.email} onClick={() => { removeRememberedAccounts(a => a.email === account.email); refreshRegistry(); }}>Remove</Button>
              </div>)}
              <Button type="button" variant="secondary" disabled={busy} onClick={addAccount}>Sign in with a different account</Button>
            </div>
          ) : page === 'mfa-login' ? (
            <form onSubmit={submit} className="stack">
              <label>{mfaFactor === 'totp' ? 'Authenticator code' : 'Recovery code'}
                <Input required type="text" name="mfaCode" autoComplete="one-time-code"
                  inputMode={mfaFactor === 'totp' ? 'numeric' : 'text'}
                  pattern={mfaFactor === 'totp' ? '[0-9]{6}' : undefined}
                  maxLength={mfaFactor === 'totp' ? 6 : 32}
                  value={mfaCode} disabled={busy} onChange={e => setMFACode(mfaFactor === 'totp' ? e.target.value.replace(/[^0-9]/g, '') : e.target.value)} />
              </label>
              <small>{mfaFactor === 'totp' ? 'Enter the six-digit code from your authenticator app.' : 'Use one of the recovery codes you saved when setting up MFA.'}</small>
              <Button type="submit" disabled={busy || !mfaLogin || now >= mfaLogin.deadline || (mfaFactor === 'totp' ? mfaCode.length !== 6 : ![26,32].includes(mfaCode.length))}>{busy ? 'Verifying…' : 'Verify and sign in'}</Button>
              <Button type="button" variant="secondary" disabled={busy} onClick={() => { setMFAFactor(mfaFactor === 'totp' ? 'recovery' : 'totp'); setMFACode(''); setFailure(''); }}>{mfaFactor === 'totp' ? 'Use a recovery code' : 'Use authenticator code'}</Button>
              <Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>Cancel and sign in again</Button>
              <small>Refreshing or leaving this page ends this local verification attempt. Start sign-in again if the proof expires.</small>
            </form>
          ) : page === 'register-link' ? (
            <div className="stack"><p>{email}</p><Button type="button" disabled={busy} onClick={verifyRegistrationLink}>Verify Email</Button><small>If you opened this link in another browser, return to your original registration tab and enter the six-digit code.</small><Button type="button" variant="link" onClick={() => navigate('login')}>Return to sign in</Button></div>
          ) : page === 'register-verified' ? (
            <div className="stack"><p role="status">✓ Your email has been verified.</p><Button type="button" onClick={() => { navigate('login'); }}>Continue to Sign In</Button></div>
          ) : page === 'email-sent' ? (
            <div className="stack"><p>A password reset email has been sent to <strong>{email}</strong> if a BDSPro account exists with this email.</p>{localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">Open Mailpit</a>}<Button type="button" disabled={busy || seconds > 0} onClick={() => perform(async () => { await authService.forgotLink({email}); cooldown(); setNotice('If the account exists, a new link has been requested.'); })}>{seconds ? 'Send again in ' + seconds + 's' : 'Resend email'}</Button><Button type="button" variant="link" onClick={() => navigate('login')}>Return to sign in</Button></div>
          ) : page === 'change-email-mailbox-sent' ? (
            <div className="stack"><p>Open the security link in your current email inbox. It expires within five minutes and only works with the original signed-in session.</p><Button type="button" variant="link" onClick={() => navigate('account')}>Return to Account</Button></div>
          ) : page === 'change-email-sent' ? (
            <div className="stack"><p>We sent a verification link to <strong>{newEmail}</strong>. It expires within 10 minutes or earlier if your session ends. Open it in this browser and confirm the change.</p><p>Your current email remains unchanged until confirmation.</p><Button type="button" disabled={busy || seconds>0} onClick={() => { const address = newEmail; if (!selectedRef.current) { choose(null, 'continue'); clearProof(); } else { navigate(user?.hasPassword ? 'change-email' : 'change-email-mailbox'); setNewEmail(address); } }}>{seconds>0 ? 'Request a new link in '+seconds+'s' : 'Request a new link'}</Button><Button type="button" variant="link" onClick={() => selectedRef.current ? navigate('account') : choose(null, 'continue')}>Return to Account</Button></div>
          ) : page === 'reset-success' || page === 'password-changed' || page === 'email-changed' || page === 'google-linked' || page === 'google-unlinked' ? (
            <div className="stack"><Button type="button" onClick={() => navigate(remembered.length ? 'continue' : 'login')}>Return to sign in</Button></div>
          ) : page === 'account' && user && selection ? (
            <AccountSettings key={selection.id+':'+user.email} user={user} sessionId={selection.id} busy={busy}
              changeEmail={address=>{navigate(user.hasPassword?'change-email':'change-email-mailbox');if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate('change-password');else{navigate('forgot');setEmail(user.email)}}}
              securitySettings={()=>{setMFAStatus(null);navigate('mfa-settings')}}
              exportData={()=>navigate('account-data')} deleteAccount={()=>navigate('delete-account')} viewTeams={()=>navigate('workspaces')}
              onInvalidSession={()=>{const record=selectedRef.current;if(record?.id===selection.id)void checkSelected(record)}} />
          ) : (
            <form onSubmit={submit} className="stack">
              {page === 'delete-account' && <>
                <p>Account: {user?.email}. This permanently deletes your profile, personal workspaces and sign-in creden          ) : page === 'profile' || page === 'onboarding' ? (
            <Profile page={page} user={user} displayName={displayName} setDisplayName={setDisplayName} username={username} setUsername={setUsername} occupation={occupation} setOccupation={setOccupation} busy={busy} submit={submit} back={backToAccount}/>
          ) : page === 'forgot' ? (
            <ForgotPassword email={email} setEmail={setEmail} fieldError={fieldError} setFieldError={setFieldError} busy={busy} submit={submit} back={backToAccount} signIn={()=>navigate('login')}/>
          ) : page === 'reset-link' ? (
            <ResetPassword password={password} setPassword={setPassword} linkValid={linkValid} busy={busy} submit={submit} back={backToAccount} forgot={()=>navigate('forgot')}/>
          ) : page === 'register-code' ? (
            <RegistrationCode challenge={challenge} now={now} code={code} setCode={setCode} busy={busy} seconds={seconds} submit={submit} checkRegistration={checkRegistration} resend={resend} startOver={()=>{setEmail(challenge?.email || '');navigate('register')}}/>
          ) : page === 'change-password' ? (
            <ChangePassword user={user} currentPassword={currentPassword} setCurrentPassword={setCurrentPassword} password={password} setPassword={setPassword} confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} signOutOthers={signOutOthers} setSignOutOthers={setSignOutOthers} busy={busy} submit={submit} back={backToAccount} navigate={navigate} setEmail={setEmail} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : page === 'delete-account' ? (
            <DeleteAccount user={user} currentPassword={currentPassword} setCurrentPassword={setCurrentPassword} deleteEmail={deleteEmail} setDeleteEmail={setDeleteEmail} deleteConfirmed={deleteConfirmed} setDeleteConfirmed={setDeleteConfirmed} busy={busy} submit={submit} back={backToAccount} navigate={navigate} setEmail={setEmail} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : ['change-email','change-email-mailbox','change-email-authorize','change-email-verify'].includes(page) ? (
            <ChangeEmail page={page} user={user} newEmail={newEmail} setNewEmail={setNewEmail} currentPassword={currentPassword} setCurrentPassword={setCurrentPassword} emailChangeAuthorization={emailChangeAuthorization} emailChangeLink={emailChangeLink} available={available} busy={busy} submit={submit} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : ['google-link','unlink-google'].includes(page) ? (
            <GoogleConnection page={page} user={user} selection={selection} currentPassword={currentPassword} setCurrentPassword={setCurrentPassword} password={password} setPassword={setPassword} busy={busy} session={session} submit={submit} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
          ) : (
            <div className="stack"><Button type="button" variant="secondary" onClick={backToAccount}>Return to BDSPro</Button></div>ain className={signedInWorkspace?'signed-in-app':'auth-app'}>
      {signedInWorkspace ? <WorkspaceLayout page={page} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigateWorkspace}
        logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>{pageContent}</WorkspaceLayout> : <AuthLayout blocked={Boolean(expired)} health={health}>{pageContent}</AuthLayout>}
      {expired && <div className="session-overlay"><section className="session-dialog" role="alertdialog" aria-modal="true" aria-labelledby="expired-title">
        <h3 id="expired-title">Session Expired</h3>
        <p>{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
        <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
        <div className="dialog-actions"><Button type="button" variant="secondary" onClick={() => { setExpired(null); navigate('continue'); }}>Sign Out</Button><Button type="button" autoFocus variant="primary" onClick={() => { setEmail(expired.reason === 'email_changed' ? '' : expired.user.email); setExpired(null); navigate('login'); }}>Sign In</Button></div>
      </section></div>}
    </main>
  );
}

