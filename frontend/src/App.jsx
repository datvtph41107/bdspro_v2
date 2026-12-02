import React, { useEffect, useRef, useState } from 'react';
import {Button, Input} from './components/ui/index.jsx';
import { request as api } from './core/http/request.js';
import { sessionService } from './services/sessionService.js';
import { accountService } from './services/accountService.js';
import { authService } from './services/authService.js';
import { mfaService } from './services/mfaService.js';
import { newMFABrowserToken, mfaLoginChallenge } from './core/security/mfa-login.js';
import './styles/tokens.css';
import './styles/global.css';
import ActiveSessions from './views/security/ActiveSessions.jsx';
import SignInMethods from './views/security/SignInMethods.jsx';
import MFASettings from './views/security/MFASettings.jsx';
import MFAEnrollment from './views/security/MFAEnrollment.jsx';
import MFAManagement from './views/security/MFAManagement.jsx';
import Workspaces from './views/workspaces/Workspaces.jsx';
import AccountData from './views/account/AccountData.jsx';
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx';
import AccountSettings from './views/account/AccountSettings.jsx';
import { records, selectedRecord, selectRecord, saveRecord, removeRecord, sameRecord, matchesSession, discardLegacy, publishSessionChange, subscribeSessionChanges } from './core/session/session-store.js';

// Local-only convenience links. Deployed HTTPS builds do not advertise
// Mailpit or a localhost mailbox; users check their actual mailbox.
const localMailbox = location.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const OAUTH = 'bdspro.local.google';
const REMEMBERED = 'bdspro.local.remembered';

function rememberedAccounts() {
  try {
    const list = JSON.parse(localStorage.getItem(REMEMBERED) || '[]');
    return Array.isArray(list) ? list.filter(a => typeof a.email === 'string' && typeof a.displayName === 'string').slice(0, 5) : [];
  } catch { return []; }
}

function rememberAccount(user, status, confirmedEmailChange = false) {
  if (!user?.email) return;
  const list = rememberedAccounts();
  const existing = user.id && list.find(a => a.id === user.id);
  const emailOwner = list.find(a => a.email === user.email);
  // An invalidated tab cannot restore a superseded address or overwrite
  // the remembered identity of a different account using the old address.
  if (status !== 'active' && !confirmedEmailChange &&
      ((existing && existing.email !== user.email) ||
       (user.id && emailOwner?.id && emailOwner.id !== user.id))) return;
  const remaining = list.filter(a => a.email !== user.email && (!user.id || a.id !== user.id));
  localStorage.setItem(REMEMBERED, JSON.stringify([{ id: user.id || existing?.id, email: user.email, displayName: user.displayName || user.email, status }, ...remaining].slice(0, 5)));
}

function readResetLink() {
  if (location.pathname !== '/auth/password/reset') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { email: params.get('email') || '', token: params.get('token') || '' };
}

const initialResetLink = readResetLink();

const REGISTRATION = 'bdspro.local.registration.';
function registrationKey(email) { return REGISTRATION + email.trim().toLowerCase(); }
function pendingRegistration(email) {
  try {
    const v = JSON.parse(localStorage.getItem(registrationKey(email)) || 'null');
    if (v?.email === email && typeof v.browserToken === 'string' && Date.now() < v.until) return v;
  } catch {}
  return null;
}
function readRegistrationLink() {
  if (location.pathname !== '/auth/register/verify') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { email: (params.get('email') || '').trim().toLowerCase(), token: params.get('token') || '' };
}
const initialRegistrationLink = readRegistrationLink();

function readEmailChangeLink() {
  if (location.pathname !== '/auth/email/change/verify') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { id: params.get('session') || '', email: params.get('email') || '', token: params.get('token') || '' };
}
const initialEmailChangeLink = readEmailChangeLink();
function readEmailChangeAuthorization() {
  if (location.pathname !== '/auth/email/change/authorize') return null;
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', '/');
  return { id: params.get('session') || '', token: params.get('token') || '' };
}
const initialEmailChangeAuthorization = readEmailChangeAuthorization();

const legacyDiscarded = discardLegacy();

const sessionReasons = {
  logout: 'You signed out of this session.',
  logout_all: 'You signed out of all sessions.',
  revoked_by_user: 'This session was revoked.',
  password_reset: 'Your password was reset. Sign in again.',
  password_changed: 'Your password was changed. Sign in again.',
  google_linked: 'Google sign-in was connected. Sign in again.',
  google_unlinked: 'Google sign-in was disconnected. Sign in with your BDSPro password.',
  email_changed: 'Your email address was changed. Sign in with your updated address.' ,
  idle_timeout: 'Your session timed out due to inactivity.',
  absolute_timeout: 'Your session has reached its maximum lifetime.',
  unknown_or_invalid: 'Your session is no longer valid.',
};
const errors = {
  recent_sign_in_required: 'Sign in again before downloading your account data.',
  password_blocked: 'Choose a different password. This password is too common or easy to guess.',
  invalid_username: 'Username must contain 3–32 ASCII letters, digits or underscores, starting with a letter or digit.',
  username_already_exists: 'This username is already taken. Choose a different username. If verifying a pending registration, start over with a new username.',
  username_immutable: 'A username has already been assigned to this account.',
  invalid_registration: 'Kiểm tra username, email và mật khẩu (ít nhất 15 ký tự).',
  personal_workspace_exists: 'You already have a personal workspace.',
  workspace_not_found: 'This workspace or invitation is unavailable.',
  workspace_forbidden: 'You do not have permission to perform this action.',
  team_access_required: 'Team access is not active. Return to the list and open the team again.',
  team_access_expired: 'Your team access has expired or been revoked. Sign in again to receive a new team grant.',
  workspace_has_members: 'Remove or transfer all other members before deleting the workspace.',
  transfer_ownership_first: 'Transfer ownership before leaving this team.',
  invite_account_not_found: 'Invite an existing verified BDSPro account.',
  already_workspace_member: 'This account is already a member.',
  invitation_expired_or_changed: 'This invitation has expired or changed. Refresh the list.',
  workspace_changed: 'Workspace changed. Return to the list and refresh before continuing.',
  leave_teams_before_deletion: 'Leave every team or transfer ownership before deleting your account.',
  confirmation_email_mismatch: 'Type your current account email to confirm.',
  account_recently_deleted: 'This account was recently deleted. Start a new Google sign-up after ten minutes.',
  mfa_required: 'Account security changed or a second factor is required. Return to settings and try again.',
  invalid_request: 'Dữ liệu không hợp lệ.',
  invalid_proof: 'Email, mã OTP hoặc token không đúng định dạng.',
  email_already_exists: 'Email đã có tài khoản. Hãy đăng nhập hoặc khôi phục mật khẩu.',
  invalid_credentials: 'Thông tin đăng nhập không hợp lệ. Nếu đăng ký Google, hãy thiết lập mật khẩu trước.',
  invalid_or_expired_code: 'OTP sai, hết hạn, đã dùng hoặc không thuộc phiên này.',
  invalid_or_expired_verification_link: 'This verification link is expired, replaced, or does not belong to this browser. Use the latest code in your original registration tab.',
  invalid_challenge: 'Phiên xác minh không hợp lệ. Hãy bắt đầu lại sau thời gian chờ.',
  resend_cooldown: 'Chưa đủ thời gian gửi lại mã.',
  reset_already_verified: 'OTP đã được xác minh. Hoàn tất đặt mật khẩu hoặc bắt đầu lại khi proof hết hạn.',
  invalid_or_expired_reset_token: 'Quyền đặt lại mật khẩu không còn hiệu lực.',
  invalid_session: 'Phiên đăng nhập hết hạn. Hãy đăng nhập lại.',
  invalid_mfa_code: 'The verification code is incorrect or has already been used.',
  invalid_or_expired_mfa_proof: 'Verification expired or was replaced. Sign in again.',
  mfa_browser_proof_required: 'Restart sign-in in this browser.',
  mfa_unavailable: 'Two-factor authentication is temporarily unavailable. Contact support if this persists.',
  browser_session_limit: 'Too many browser sessions. Sign out of unused accounts or revoke expired sessions before signing in again.',
  invalid_request_origin: 'Open BDSPro at its configured frontend URL and try again.',
  cookie_transport_unavailable: 'Cookie sign-in is unavailable. Check the backend and configured frontend origin.',
  session_identity_mismatch: 'The selected session no longer matches this account. Sign in again.',
  invalid_or_expired_reauth_proof: 'Verification expired or was already used. Start again in Account Settings.',
  mailbox_reauth_unavailable: 'Current-email verification is only available for eligible Google-only accounts.',
  password_not_set: 'No local password is configured. Use email recovery to set one.',
  invalid_or_expired_email_change_link: 'This email change link has expired, was replaced, or does not belong to the issuing session. Start again in Account Settings.',
  email_unchanged: 'Enter an email address different from your current address.',
  identity_changed_retry: 'Your account changed while signing in. Start Google sign-in again.',
  password_confirmation_mismatch: 'The new passwords do not match.',
  delivery_failed: 'Gửi email thất bại. Vui lòng thử gửi lại sau 60 giây.',
  try_later: 'Quá nhiều yêu cầu. Hãy thử lại sau.',
  google_not_configured: 'Backend chưa cấu hình Google OAuth.',
  account_link_required: 'This account requires explicit Google linking. Sign in with your password, then connect Google in Account Settings.',
  google_email_mismatch: 'Email Google không khớp email tài khoản.',
  google_already_linked: 'Tài khoản Google đã được liên kết.',
  google_not_linked: 'Google is no longer connected to this account.',
  last_sign_in_method: 'Set a BDSPro password before disconnecting your only sign-in method.',
  email_verification_required: 'Google không có email đủ điều kiện; hãy đăng ký email trước.',
  google_authentication_failed: 'Google từ chối xác thực. Hãy bắt đầu lại.',
  invalid_or_expired_google_state: 'Phiên Google đã hết hạn hoặc được sử dụng.',
  internal_error: 'Backend gặp lỗi. Kiểm tra terminal Go.',
  unexpected_response: 'Backend trả dữ liệu không mong đợi. Kiểm tra proxy và server.',
};

function readCallback() {
  if (location.pathname !== '/auth/google/callback') return null;
  const params = new URLSearchParams(location.search);
  let stored = null;
  try { stored = JSON.parse(sessionStorage.getItem(OAUTH) || 'null'); } catch {}
  sessionStorage.removeItem(OAUTH);
  history.replaceState(null, '', '/');
  if (params.has('error')) return { error: 'Google sign-in was cancelled or rejected. Please try again.', from: stored?.from };
  if (!stored || stored.state !== params.get('state') || !params.get('code') ||
      !['login', 'link'].includes(stored.intent) || Date.now() - stored.startedAt > 600000) {
    return { error: 'Google sign-in timed out or is invalid. Please try again.', from: stored?.from };
  }
  return { intent: stored.intent, code: params.get('code'), state: stored.state, browserToken: stored.browserToken, staySignedIn: stored.staySignedIn === true, from: stored.from };
}

const initialCallback = readCallback();
// A recovery link is independent of the account selected in this tab.
// Keep other credentials in the registry; do not sign them out.
if (initialResetLink || initialRegistrationLink || initialEmailChangeLink || initialEmailChangeAuthorization || initialCallback?.intent === 'login') selectRecord(null);
const initialRecord = selectedRecord();

export default function App() {
  const [page, setPage] = useState(initialEmailChangeAuthorization ? 'change-email-authorize' : initialEmailChangeLink ? 'change-email-verify' : initialRegistrationLink ? 'register-link' : initialResetLink ? 'reset-link' : initialCallback?.intent === 'link' && initialRecord ? 'google-link' : initialCallback?.from === 'register' ? 'register' : initialRecord ? 'loading' : rememberedAccounts().length || records().length ? 'continue' : 'login');
  const [selection, setSelection] = useState(initialRecord);
  const selectedRef = useRef(initialRecord);
  const session = selection?.id || '';
  const pageRef = useRef(page);
  pageRef.current = page;
  const [available, setAvailable] = useState(records);
  const [activeSessions, setActiveSessions] = useState(null);
  const [methods, setMethods] = useState(null);
  const [mfaStatus, setMFAStatus] = useState(null);
  const [stepUp, setStepUp] = useState(null);
  const [expired, setExpired] = useState(null);
  const [connection, setConnection] = useState('online');
  const inFlight = useRef(false);
  const lastActivity = useRef(0);
  const [user, setUser] = useState(null);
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
  const [remembered, setRemembered] = useState(rememberedAccounts);
  const [fieldError, setFieldError] = useState('');
  const [callback, setCallback] = useState(initialCallback);
  const [notice, setNotice] = useState(initialCallback?.error || (initialCallback?.intent === 'link' && !initialRecord ? 'The linking session is missing. Sign in and retry linking.' : legacyDiscarded ? 'Session storage was upgraded. Please sign in again.' : ''));
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [health, setHealth] = useState('checking');
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    api('/ready').then(() => setHealth('ready')).catch(() => setHealth('unavailable'));
    return () => clearInterval(timer);
  }, []);

  function refreshRegistry() {
    setAvailable(records());
    setRemembered(rememberedAccounts());
  }

  // Profile data is authoritative only after a server read for the selected
  // session. Update presentation metadata, never credential or session identity.
  function applyProfile(record, data) {
    if (!sameRecord(selectedRef.current, record)) return false;
    if (data.user.id !== record.user.id || data.user.email !== record.user.email) {
      expire(record);
      return false;
    }
    const current = selectedRef.current;
    if (current.user.displayName !== data.user.displayName) {
      const updated = { ...current, user: { ...current.user, displayName: data.user.displayName } };
      saveRecord(updated);
      selectRecord(updated);
      selectedRef.current = updated;
    }
    setUser(data.user);
    setDisplayName(data.user.displayName || '');
    setUsername(data.user.username || '');
    setOccupation(data.occupation || '');
    rememberAccount(data.user, 'active');
    refreshRegistry();
    return true;
  }

  function choose(record, nextPage = 'loading') {
    setMFALogin(null); setMFACode(''); setMFAFactor('totp');
    selectedRef.current = record;
    selectRecord(record);
    setSelection(record);
    setUser(null);
    setDisplayName('');
    setUsername('');
    setOccupation('');
    setActiveSessions(null);
    setMethods(null);
    setMFAStatus(null);
    setStepUp(null);
    setConnection('online');
    lastActivity.current = 0;
    setPage(nextPage);
    refreshRegistry();
  }

  function forgetInvalid(record, reason) {
    removeRecord(record);
    if(reason==='account_deleted') {localStorage.setItem(REMEMBERED,JSON.stringify(rememberedAccounts().filter(a=>a.id!==record.user.id)));refreshRegistry();return;}
    if (!records().some(item => item.user.id === record.user.id)) {
      rememberAccount(record.user, ['logout','logout_all'].includes(reason) ? 'signed_out' : 'expired');
    }
    refreshRegistry();
  }

  function expire(record, reason = 'unknown_or_invalid') {
    forgetInvalid(record, reason);
    if (!sameRecord(selectedRef.current, record)) return;
    const previousPage = pageRef.current;
    const recovery = ['forgot','email-sent','reset-link','reset-success','register-code','register-link','register-verified'].includes(previousPage);
    choose(null, recovery ? previousPage : 'continue');
    if (!recovery) {
      clearProof();
      setCallback(null);
      setExpired({ user: record.user, reason });
    }
  }

  async function checkSelected(record, confirmedUnauthorized = false) {
    try {
      const result = await sessionService.session(record.id);
      if (!matchesSession(record, result.session)) { expire(record); return null; }
      if (sameRecord(selectedRef.current, record)) setConnection('online');
      return result;
    } catch (err) {
      if (err.status === 401 && err.message === 'invalid_session') {
        expire(record, err.body?.reason);
      } else if (confirmedUnauthorized) {
        expire(record);
      } else if (sameRecord(selectedRef.current, record)) setConnection('unavailable');
      return null;
    }
  }

  async function verifyCandidates() {
    const candidates = records();
    await Promise.all(candidates.map(async record => {
      if (sameRecord(selectedRef.current, record)) return;
      try { const result = await sessionService.session(record.id); if (!matchesSession(record, result.session)) forgetInvalid(record); }
      catch (err) {
        if (err.status === 401 && err.message === 'invalid_session') forgetInvalid(record, err.body?.reason);
      }
    }));
    refreshRegistry();
  }

  useEffect(() => {
    if (!selection) return;
    const record = selection;
    let active = true;
    async function loadProfile() {
      try {
        const status = await checkSelected(record);
        if (!status || !active || !sameRecord(selectedRef.current, record)) return;
        const data = await accountService.profile(record.id);
        if (!active || !sameRecord(selectedRef.current, record)) return;
        if (!applyProfile(record, data)) return;
        if (pageRef.current === 'loading') setPage(data.onboardingCompleted ? 'account' : 'onboarding');
        setConnection('online');
      } catch (err) {
        if (!active || !sameRecord(selectedRef.current, record)) return;
        if (err.status === 401 && err.message === 'invalid_session') {
          const status = await checkSelected(record, true);
          if (status && sameRecord(selectedRef.current, record)) setFailure('Could not load profile. Retry.');
        }
        else { setConnection('unavailable'); setFailure(err.message); }
      }
    }
    loadProfile();
    return () => { active = false; };
  }, [selection]);

  // Poll only the selected session. Revalidate on focus or an invalidation hint.
  // Hidden tabs catch up when visible again. Do not treat polling as activity.
  useEffect(() => {
    let stopped = false;
    let checking = false;
    let pending = false;
    async function check(includeCandidates = false) {
      if (stopped || document.visibilityState === 'hidden') return;
      if (checking) { pending = pending || includeCandidates; return; }
      checking = true;
      try {
        const record = selectedRef.current;
        if (record) await checkSelected(record);
        if (pageRef.current === 'continue') await verifyCandidates();
      } finally {
        checking = false;
        if (pending && !stopped) { pending = false; void check(true); }
      }
    }
    const recheck = () => { refreshRegistry(); void check(true); };
    const timer = setInterval(() => { void check(); }, 60000);
    window.addEventListener('focus', recheck);
    document.addEventListener('visibilitychange', recheck);
    const unsubscribe = subscribeSessionChanges(recheck);
    void check(true);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener('focus', recheck);
      document.removeEventListener('visibilitychange', recheck);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (page === 'continue') void verifyCandidates();
  }, [page]);

  // Only trusted user input on a visible authenticated page counts as activity.
  useEffect(() => {
    function activity(event) {
      const record = selectedRef.current;
      if (!record || !event.isTrusted || document.visibilityState !== 'visible' ||
          !['account','onboarding','profile','sessions','google-link','change-password','change-email','change-email-sent','change-email-mailbox','change-email-mailbox-sent','sign-in-methods','unlink-google','mfa-settings','mfa-enrollment','mfa-regenerate','mfa-disable','workspaces','delete-account','account-data'].includes(pageRef.current)) return;
      const now = Date.now();
      if (now - lastActivity.current < 60000) return;
      lastActivity.current = now;
      sessionService.activity(record.id).catch(err => {
        if (err.status === 401 && err.message === 'invalid_session') void checkSelected(record, true);
        else if (sameRecord(selectedRef.current, record)) setConnection('unavailable');
      });
    }
    window.addEventListener('pointerdown', activity);
    window.addEventListener('keydown', activity);
    return () => {
      window.removeEventListener('pointerdown', activity);
      window.removeEventListener('keydown', activity);
    };
  }, []);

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

  function cooldown(value = 60) {
    setNow(Date.now());
    setUntil(Date.now() + value * 1000);
  }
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
    if (data.transport !== 'cookie' || !data.session || !data.user) throw new Error('cookie_transport_unavailable');
    const record = { id: data.session.id, createdAt: data.session.createdAt, mode: data.session.mode,
      user: { id: data.user.id, email: data.user.email, displayName: data.user.displayName } };
    // Keep a non-secret candidate if a response is committed but verification
    // is temporarily unavailable. Never treat a stored entry as authorization.
    saveRecord(record);
    try {
      const status = await sessionService.session(record.id);
      if (!matchesSession(record, status.session)) throw new Error('session_identity_mismatch');
    } catch (err) {
      if (err.status === 401 || err.message === 'session_identity_mismatch') removeRecord(record);
      choose(null, 'continue');
      throw err;
    }
    rememberAccount(record.user, 'active');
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
      if (err.status === 401 && err.message === 'invalid_session') {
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
      if (typeof data?.enabled !== 'boolean') throw new Error('unexpected_response');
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
    if (typeof data?.enabled !== 'boolean' || typeof data.passwordConfigured !== 'boolean' ||
        !Number.isInteger(data.recoveryCodesRemaining) || data.recoveryCodesRemaining < 0 ||
        data.recoveryCodesRemaining > 10 || (!data.enabled && data.recoveryCodesRemaining !== 0) ||
        (data.enrollmentAvailable !== undefined && typeof data.enrollmentAvailable !== 'boolean') ||
        (data.enrollmentAvailable === true && (data.enabled || !data.passwordConfigured)) ||
        (data.managementAvailable !== undefined && typeof data.managementAvailable !== 'boolean') ||
        (data.managementAvailable === true && (!data.enabled || !data.passwordConfigured))) {
      throw new Error('unexpected_response');
    }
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
    setRegistrationLinkToken(''); setChallenge(null); setResetToken(''); setPassword(''); setCurrentPassword(''); setConfirmPassword(''); setNewEmail(''); setEmailChangeLink(null); setEmailChangeAuthorization(null); setSignOutOthers(true); setShowPassword(false); setCode(''); setUntil(0);
  }
  function navigate(next) {
    clearProof(); setFieldError(''); setFailure(''); setNotice(''); setPage(next);
    setStaySignedIn(next === 'register');
    if (next === 'forgot' && !email.includes('@')) setEmail('');
  }
  async function perform(fn) {
    if (inFlight.current) return;
    inFlight.current = true;
    const requestSelection = selectedRef.current;
    setBusy(true); setFailure(''); setFieldError(''); setNotice('');
    try { await fn(); }
    catch (err) {
      if (err.retryAfter) cooldown(err.retryAfter);
      if (err.status === 401 && err.message === 'invalid_session' && requestSelection) {
        const status = await checkSelected(requestSelection, pageRef.current !== 'google-link');
        if (status && sameRecord(selectedRef.current, requestSelection)) setFailure('The request could not be authenticated. Please retry.');
        return;
      }
      if (err.message === 'email_already_exists') { setFieldError('email_already_exists'); return; }
      setFailure((errors[err.message] || err.message || 'Không kết nối được backend.') +
        (err.status ? ' (' + err.status + ')' : ''));
    } finally { inFlight.current = false; setBusy(false); }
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
    sessionStorage.setItem(OAUTH, JSON.stringify({
      intent, browserToken: data.browserToken, state: url.searchParams.get('state'), startedAt: Date.now(),
      staySignedIn: intent === 'login' && staySignedIn, from: page,
    }));
    location.assign(url.href);
  }
  function updateRegistrationTiming(data,pending) {
    const expiresAt=Date.parse(data?.expiresAt),until=Date.parse(data?.resendUntil);
    if (!Number.isFinite(expiresAt)||!Number.isFinite(until)||expiresAt>until) throw new Error('unexpected_response');
    const next={email:pending.email,browserToken:pending.browserToken,expiresAt,until};
    try {localStorage.setItem(registrationKey(next.email),JSON.stringify(next))}catch{}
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
      case 'register':
        try { beginRegistration(await authService.register({ username: username.trim(), email: address, password }), address); }
        catch (err) {
          if (err.status === 503 && err.body?.browserToken) {
            beginRegistration(err.body, address);
          }
          throw err;
        }
        break;
      case 'login': {
        const browserToken = newMFABrowserToken();
        await acceptPrimaryLogin(await authService.login({ identifier: email.trim(), password, staySignedIn, browserToken }), browserToken);
        break;
      }
      case 'mfa-login': {
        if (!mfaLogin || Date.now() >= mfaLogin.deadline) {
          navigate('login');
          throw new Error('invalid_or_expired_mfa_proof');
        }
        try {
          const data = await mfaService.completeMFA({
            loginProof: mfaLogin.loginProof, browserToken: mfaLogin.browserToken,
            factor: mfaFactor, code: mfaCode,
          });
          // Completion must be an authenticated response, never a new challenge.
          clearProof();
          await acceptSession(data);
        } catch (err) {
          if (err.message === 'invalid_or_expired_mfa_proof') navigate('login');
          throw err;
        } finally { setMFACode(''); }
        break;
      }
      case 'forgot':
        await authService.forgotLink({ email: address }); setEmail(address); cooldown(); setPage('email-sent');
        break;
      case 'change-email-mailbox': {
        const record = selectedRef.current;
        if (!record) throw new Error('invalid_session');
        await accountService.requestEmailChangeReauth(record.id);
        if (sameRecord(selectedRef.current, record)) setPage('change-email-mailbox-sent');
        break;
      }
      case 'change-email-authorize': {
        const link = emailChangeAuthorization;
        const record = records().find(item => item.id === link?.id);
        if (!record || !link?.token) throw new Error('invalid_or_expired_reauth_proof');
        try {
          const status = await sessionService.session(record.id);
          if (!matchesSession(record, status.session)) throw new Error('invalid_or_expired_reauth_proof');
          const profile = await accountService.me(record.id);
          if (profile.id !== record.user.id || profile.email !== record.user.email || profile.hasPassword) throw new Error('mailbox_reauth_unavailable');
          const result = await accountService.requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), reauthToken: link.token }, record.id);
          setNewEmail(result.newEmail);
          cooldown(result.retryAfter || 60);
          setPage('change-email-sent');
          setNotice('Verification link sent to your new email.');
        } finally { setEmailChangeAuthorization(null); }
        break;
      }
      case 'change-email': {
        const record = selectedRef.current;
        if (!record || !user?.hasPassword) throw new Error('password_not_set');
        try {
          const proof = await authService.reauthenticate({ purpose: 'change_email', currentPassword, ...stepUpBody() }, record.id);
          if (!sameRecord(selectedRef.current, record)) break;
          const result = await accountService.requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), reauthToken: proof.reauthToken }, record.id);
          if (!sameRecord(selectedRef.current, record)) break;
          setNewEmail(result.newEmail);
          cooldown(result.retryAfter || 60);
          setPage('change-email-sent');
          setNotice('Verification link sent to your new email.');
        } catch (err) {
          if (err.message === 'email_already_exists') throw new Error('This email address already belongs to another account.');
          throw err;
        } finally { setCurrentPassword(''); setMFACode(''); }
        break;
      }
      case 'change-email-verify': {
        // The fragment selects only public metadata. The HttpOnly cookie
        // and the server's session-bound link proof authorize the mutation.
        const link = emailChangeLink;
        const record = records().find(item => item.id === link?.id);
        if (!record || !link.token || !link.email) throw new Error('invalid_or_expired_email_change_link');
        try {
          const status = await sessionService.session(record.id);
          if (!matchesSession(record, status.session)) throw new Error('invalid_or_expired_email_change_link');
          const profile = await accountService.me(record.id);
          if (profile.id !== record.user.id || profile.email !== record.user.email) throw new Error('invalid_or_expired_email_change_link');
          const result = await accountService.verifyEmailChange({ newEmail: link.email, linkToken: link.token }, record.id);
          forgetInvalid(record, 'email_changed');
          publishSessionChange();
          await verifyCandidates();
          // This response is from the successful authenticated mutation;
          // other tabs do not learn the new address from an expired token.
          const newSession = records().find(item => item.user.id === record.user.id && item.user.email === result.email);
          rememberAccount({ ...record.user, email: result.email }, newSession ? 'active' : 'expired', true);
          refreshRegistry();
          if (sameRecord(selectedRef.current, record) || !selectedRef.current) {
            setExpired(null); choose(null, 'email-changed'); setEmail(result.email); clearProof();
          }
        } catch (err) {
          if (err.message === 'email_already_exists') throw new Error('This email address already belongs to another account.');
          throw err;
        } finally { setEmailChangeLink(null); }
        break;
      }
      case 'change-password': {
        const record = selectedRef.current;
        if (!record || !user?.hasPassword) throw new Error('password_not_set');
        if (password !== confirmPassword) throw new Error('password_confirmation_mismatch');
        try {
          const proof = await authService.reauthenticate({ purpose: 'change_password', currentPassword, ...stepUpBody() }, record.id);
          setCurrentPassword('');
          if (!sameRecord(selectedRef.current, record)) break;
          await accountService.changePassword({ reauthToken: proof.reauthToken, newPassword: password, signOutOthers }, record.id);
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
          setCurrentPassword(''); setPassword(''); setConfirmPassword(''); setMFACode('');
        }
        break;
      }
      case 'profile':
      case 'onboarding': {
        const record = selectedRef.current;
        if (!record) throw new Error('invalid_session');
        await accountService.saveProfile({ displayName: displayName.trim(), occupation, username: username.trim() }, record.id);
        if (!sameRecord(selectedRef.current, record)) break;
        // A committed profile change is safe to repeat if the following read
        // fails. Do not guess server normalization or update another account.
        const data = await accountService.profile(record.id);
        if (!applyProfile(record, data)) break;
        setPage(page==='profile'?'profile':'account');
        setNotice('Profile saved.');
        break;
      }
      case 'register-code':
        await authService.verifyRegistration({ ...proof(), code });
        finishRegistration(challenge.email);
        break;
      case 'reset-link': {
        const resetEmail = email;
        await authService.reset({ email: resetEmail, resetToken, password });
        // The server invalidates this account's old sessions. Do not clear
        // another account or a new session issued concurrently after reset.
        const record = selectedRef.current;
        if (record?.user.email === resetEmail) await checkSelected(record);
        await verifyCandidates();
        const saved = rememberedAccounts().find(a => a.email === resetEmail);
        if (saved && !records().some(item => item.user.email === resetEmail)) rememberAccount(saved, 'expired');
        refreshRegistry();
        publishSessionChange();
        choose(null, 'reset-success');
        setEmail(resetEmail); navigate('reset-success');
        break;
      }
      case 'google-link': {
        const record = selectedRef.current;
        if (!callback || !record) throw new Error('Phiên liên kết không hợp lệ.');
        try {
          const factor = stepUpBody();
          await authService.googleComplete({ ...googleBody(callback, password), ...(factor.factor ? {factor:factor.factor,mfaCode:factor.code} : {}) }, record.id);
          await signInMethodChanged(record, 'google_linked');
        } finally {
          setCallback(null); setPassword(''); setMFACode('');
          if (sameRecord(selectedRef.current, record)) setPage('account');
        }
        break;
      }
      case 'delete-account': {
        const record=selectedRef.current;
        if(!record||!user?.hasPassword||!deleteConfirmed||deleteEmail.trim().toLowerCase()!==record.user.email) throw new Error('confirmation_email_mismatch');
        try {
          const result=await accountService.deleteAccount({currentPassword,confirmEmail:deleteEmail,...stepUpBody()},record.id);
          if(result?.status!=='account_deleted'||result.signInRequired!==true) throw new Error('unexpected_response');
          for(const candidate of records()) if(candidate.user.id===record.user.id) removeRecord(candidate);
          localStorage.setItem(REMEMBERED,JSON.stringify(rememberedAccounts().filter(a=>a.id!==record.user.id&&a.email!==record.user.email)));
          publishSessionChange();
          if(sameRecord(selectedRef.current,record)||!selectedRef.current){
            choose(null,'login');clearProof();setEmail('');setExpired(null);setNotice('Your account was permanently deleted.');
          }else refreshRegistry();
        } finally {setCurrentPassword('');setMFACode('')}
        break;
      }
      case 'unlink-google': {
        const record = selectedRef.current;
        if (!record) throw new Error('invalid_session');
        try {
          const proof = await authService.reauthenticate({ purpose: 'unlink_google', currentPassword, ...stepUpBody() }, record.id);
          if (!sameRecord(selectedRef.current, record)) break;
          await accountService.unlinkGoogle({ reauthToken: proof.reauthToken }, record.id);
          await signInMethodChanged(record, 'google_unlinked');
        } finally { setCurrentPassword(''); setMFACode(''); }
        break;
      }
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

  const otpPage = page === 'register-code';
  const titles = {
    login: ['Sign in to BDSPro', ''],
    'mfa-login': ['Two-factor authentication', 'Verify your authenticator or use an unused recovery code.'],
    continue: ['Continue using BDSPro', ''],
    onboarding: ['Welcome to BDSPro! Tell us a bit about yourself.', ''],
    'email-sent': ['Email sent', ''],
    'reset-link': ['Reset your password', 'Enter your new password. You will be logged out of all your active sessions.'],
    'reset-success': ['Your password has been reset!', 'Sign in again with your new password.'],
    register: ['Create BDSPro account', ''],
    forgot: ['Reset your password', 'Enter your email address and we will send you a link to reset your password.'],
    'register-code': ['Verify your account', ''],
    'register-link': ['Verify your email', 'Opening the verification link in your registration browser.'],
    'register-verified': ['Account successfully verified!', 'Sign in to continue using BDSPro.'],
    'google-link': ['Xác nhận liên kết Google', 'Nhập mật khẩu BDSPro hiện tại để hoàn tất.'],
    account: ['Account', ''],
    profile: ['Profile', 'Manage your personal information.'],
    'account-data': ['Account data and security activity','Review and download your account information.'],
    workspaces: ['Teams and workspaces','Manage membership and resource ownership.'],
    'delete-account': ['Delete account','Permanent account deletion. Leave teams or transfer ownership before continuing.'],
    sessions: ['Active sessions', ''],
    'sign-in-methods': ['Sign-in methods', 'Manage how you sign in to BDSPro.'],
    'mfa-settings': ['Two-factor authentication settings', 'Review the security status of this account.'],
    'mfa-enrollment': ['Set up authenticator', 'Protect your BDSPro account with an authenticator app.'],
    'mfa-regenerate': ['Regenerate recovery codes', 'Verify your password and existing factor.'],
    'mfa-disable': ['Disable two-factor authentication', 'Verify your password and existing factor.'],
    'unlink-google': ['Disconnect Google', 'Verify your current BDSPro password. All existing sessions will end.'],
    'google-linked': ['Google is connected!', 'Sign in again with your password or connected Google account.'],
    'google-unlinked': ['Google is disconnected', 'Sign in with your BDSPro email and password.'],
    'change-email-mailbox': ['Confirm your current email', 'We will send a security link to your verified current mailbox.'],
    'change-email-mailbox-sent': ['Check your current email', 'Open the latest link in this browser within five minutes.'],
    'change-email-authorize': ['Enter your new email', 'Your current-mailbox proof authorizes only this email change request.'],
    'change-email': ['Update Email Address', 'Verify your current password and your new email. All existing sessions will end after the change.'],
    'change-email-sent': ['Check your new email', 'Open the verification link in this browser.'],
    'change-email-verify': ['Confirm your new email', 'Confirm this change only if you requested it. All sessions for this account will end.'],
    'email-changed': ['Your email address has been updated!', 'Sign in again using your updated email address.'],
    'change-password': ['Change Password', 'Verify your current password before choosing a new one. This session will end after the change.'],
    'password-changed': ['Your password has been changed!', 'Sign in again with your new password.'],
    loading: ['Checking your session', ''],
  };
  const [title, subtitle] = titles[page];
  const occupations = [['broker','Real estate broker'],['investor','Investor'],['property_owner','Property owner'],['buyer_renter','Buyer / Renter'],['business','Real estate business'],['student','Student / Educator'],['other','Other']];
  const simplePage = ['register','login','mfa-login','forgot','reset-link','reset-success','email-sent','continue'].includes(page);
  const workspacePages = ['account','profile','sessions','sign-in-methods','workspaces','account-data','delete-account','change-password','change-email','change-email-mailbox','change-email-mailbox-sent','change-email-sent','google-link','unlink-google','mfa-settings','mfa-enrollment','mfa-regenerate','mfa-disable'];
  // Only a validated session + loaded canonical profile can render the signed-in shell.
  const signedInWorkspace = Boolean(selection && user && workspacePages.includes(page));
  function navigateWorkspace(next) {
    if(next===page)return;
    if(next==='profile'){
      setDisplayName(user?.displayName||'');setUsername(user?.username||'');
    }
    if(next==='sessions'){setActiveSessions(null);navigate(next);void perform(loadSessions);return;}
    if(next==='sign-in-methods'){setMethods(null);navigate(next);void perform(loadMethods);return;}
    navigate(next);
  }
  const pageContent = (
        <div className={signedInWorkspace ? 'workspace-page' : simplePage ? 'auth-card signup-card' : page === 'onboarding' ? 'auth-card onboarding-card' : 'auth-card'}>
          {!signedInWorkspace && !simplePage && page !== 'onboarding' && <p className="eyebrow">BDSPro Identity</p>}
          <h2>{title}</h2>{subtitle && <p className="subtitle">{subtitle}</p>}
          {notice && <div className="notice" role="status">{notice}</div>}
          {failure && <div className="error" role="alert">{failure}</div>}
          {connection === 'unavailable' && selection && <div className="error" role="status">Cannot verify session right now. Check your connection. This is not a sign-out.</div>}
          {page === 'loading' ? (
            <div className="stack"><p>Checking account information…</p><Button variant="secondary" disabled={busy} onClick={() => { if (selection) setSelection({ ...selection }); }}>Retry</Button><Button variant="link" disabled={busy} onClick={openAccountChooser}>Switch account</Button></div>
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
                <Button type="button" variant="link" disabled={busy} aria-label={'Forget ' + account.email} onClick={() => { const list = rememberedAccounts().filter(a => a.email !== account.email); localStorage.setItem(REMEMBERED, JSON.stringify(list)); refreshRegistry(); }}>Remove</Button>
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
                <p>Account: {user?.email}. This permanently deletes your profile, personal workspaces and sign-in credentials. Team data is not deleted automatically.</p>
                {!user?.hasPassword ? <><p>Set a BDSPro password before deleting your account.</p><Button type="button" variant="secondary" onClick={()=>{navigate('forgot');setEmail(user?.email||'')}}>Set password</Button></> : <>
                  <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label>
                  <label>Type your email to confirm<Input required type="email" value={deleteEmail} onChange={e=>setDeleteEmail(e.target.value)}/></label>
                  <label><Input type="checkbox" checked={deleteConfirmed} onChange={e=>setDeleteConfirmed(e.target.checked)}/> I understand this cannot be undone</label>
                  <Button type="button" variant="secondary" disabled={busy} onClick={()=>navigate('workspaces')}>Review teams and workspaces</Button>
                </>}
              </>}
              {page === 'unlink-google' && <>
                <p className="identity">{user?.email || selection?.user.email}</p>
                <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <small>This disconnects Google from this BDSPro account, not from your Google Account. Reconnecting requires verified matching email and current BDSPro password.</small>
              </>}
              {page === 'change-email-mailbox' && <><p>Current email: <strong>{user?.email}</strong></p><small>This confirms access to your current mailbox, not a fresh Google password check.</small></>}
              {page === 'change-email-authorize' && <>
                <p>Account: <strong>{records().find(item => item.id === emailChangeAuthorization?.id)?.user.email || 'Issuing session unavailable'}</strong></p>
                <label>New email<Input required type="email" autoComplete="email" maxLength={254} value={newEmail} onChange={e => setNewEmail(e.target.value)} /></label>
              </>}
              {page === 'change-email' && <>
                <p className="identity">Current email: {user?.email}</p>
                <label>New email<Input required type="email" autoComplete="email" maxLength={254} value={newEmail} onChange={e => setNewEmail(e.target.value)} /></label>
                <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <small>Your linked Google identity stays attached to your BDSPro account.</small>
              </>}
              {page === 'change-email-verify' && <>
                <p>Account: <strong>{records().find(item => item.id === emailChangeLink?.id)?.user.email || 'Issuing session unavailable'}</strong></p>
                <p>New email: <strong>{emailChangeLink?.email || 'Link unavailable'}</strong></p>
                <small>Use the latest link in the same browser. If the session ended or the link expired, sign in and request a new link in Account Settings.</small>
              </>}
              {page === 'change-password' && <>
                <p className="identity">{user?.email}</p>
                <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <label>New password<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={password} onChange={e => setPassword(e.target.value)} /><small>At least 15 characters, maximum 256 bytes.</small></label>
                <label>Confirm new password<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
                <label className="stay-signed-in"><Input type="checkbox" checked={signOutOthers} onChange={e => setSignOutOthers(e.target.checked)} />Sign out from all other sessions</label>
                <small>Your current session will always end. Other sessions remain active only if you uncheck this option.</small>
                <Button type="button" variant="link" disabled={busy} onClick={() => { navigate('forgot'); setEmail(user?.email || ''); }}>Forgot current password?</Button>
              </>}
              {['onboarding','profile'].includes(page) && <><label>{page==='profile'?'Display name':'What is your name?'}<Input required maxLength={100} value={displayName} onChange={e => setDisplayName(e.target.value)} /></label><label>Username<Input name="profile-username" required maxLength={32} minLength={3} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" readOnly={Boolean(user?.username)} value={username} onChange={e => setUsername(e.target.value)} /></label><fieldset className="occupation"><legend>What best describes your role?</legend><div>{occupations.map(([value,label]) => <label key={value} className={occupation === value ? 'selected' : ''}><Input type="radio" name="occupation" value={value} checked={occupation === value} onChange={() => setOccupation(value)} required />{label}</label>)}</div></fieldset></>}
              {page === 'login' && failure && <div className="reset-hint">If you signed up with Google and have not set a BDSPro password, <Button type="button" variant="link" onClick={() => navigate('forgot')}>reset your password</Button> first.</div>}
              {['register', 'login', 'forgot'].includes(page) && <label>{page === 'register' ? 'Work email' : page === 'login' ? 'Username or email' : 'Email'}<Input name="email" required type={page === 'login' ? 'text' : 'email'} autoComplete={page === 'login' ? 'username' : 'email'} aria-invalid={fieldError === 'email_already_exists'} value={email} onChange={e => { setEmail(e.target.value); setFieldError(''); }} />{fieldError === 'email_already_exists' && <span className="field-error">There’s already an account with this email address. Use a different email or <Button type="button" variant="link" onClick={() => navigate('login')}>Sign in</Button> with this address.</span>}</label>}
              {page === 'register' && <label>Username<Input name="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} /><small>3–32 letters, digits or underscores. Start with a letter or digit.</small></label>}
              {otpPage && <label>Verification code
                <span className="verification-recipient">We have sent a verification code to <strong>{challenge?.email}</strong></span>
                {Number.isFinite(challenge?.expiresAt)&&<small>{now>=challenge.expiresAt?'Code and link expired. Request a new email.':'Code and link expire in '+Math.ceil((challenge.expiresAt-now)/1000)+'s.'} Server verifies the actual deadline.</small>}
                <Input required inputMode="numeric" autoComplete="one-time-code" placeholder="Enter 6 digit code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
              </label>}
              {page === 'register' ? (
                <div className="signup-password">
                  <div className="password-heading"><label htmlFor="signup-password">Password</label><Button type="button" variant="link" className="password-toggle" aria-controls="signup-password" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</Button></div>
                  <Input id="signup-password" name="password" required type={showPassword ? 'text' : 'password'} minLength={15} maxLength={256} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
              ) : ['login','reset-link','google-link'].includes(page) && <label>{['reset-link'].includes(page) ? 'New password' : page === 'google-link' ? 'Mật khẩu hiện tại' : 'Password'}<Input required type="password" minLength={['reset-link'].includes(page) ? 15 : undefined} maxLength={256} autoComplete={['reset-link'].includes(page) ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />{page === 'reset-link' && <small>Ít nhất 15 ký tự, tối đa 256 byte.</small>}</label>}
              {sensitivePage && <>{!stepUpReady ? <small>Reading account security status…</small> : stepUp.enabled && <>
                <label>{mfaFactor === 'totp' ? 'Authenticator code' : 'Recovery code'}
                  <Input required type="text" autoComplete="one-time-code" inputMode={mfaFactor === 'totp' ? 'numeric' : 'text'}
                    pattern={mfaFactor === 'totp' ? '[0-9]{6}' : undefined} maxLength={mfaFactor === 'totp' ? 6 : 32}
                    value={mfaCode} disabled={busy} onChange={e => setMFACode(mfaFactor === 'totp' ? e.target.value.replace(/[^0-9]/g,'') : e.target.value)} />
                </label>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => { setMFAFactor(mfaFactor === 'totp' ? 'recovery' : 'totp'); setMFACode(''); }}>
                  {mfaFactor === 'totp' ? 'Use a recovery code' : 'Use authenticator code'}
                </Button>
              </>}</>}
              {['register','login'].includes(page) && <label className="stay-signed-in"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} onChange={e => setStaySignedIn(e.target.checked)} />Stay signed in</label>}
              {page === 'register' && <small>Stay signed in applies to Google sign-up here. After email verification, choose your session preference when you sign in.</small>}
              <Button variant={page==='delete-account'?'danger':'primary'} disabled={busy || (page === 'delete-account' && (!user?.hasPassword || !deleteConfirmed || deleteEmail.trim().toLowerCase()!==user.email)) || (sensitivePage && (!stepUpReady || (stepUp.enabled && (mfaFactor === 'totp' ? mfaCode.length !== 6 : ![26,32].includes(mfaCode.length))))) || (page === 'google-link' && !session) || (page === 'reset-link' && !linkValid) || (['onboarding','profile'].includes(page) && !occupation) || (page === 'change-email-verify' && (!emailChangeLink?.token || !records().some(item => item.id === emailChangeLink.id))) || (page === 'change-email-authorize' && (!emailChangeAuthorization?.token || !records().some(item => item.id === emailChangeAuthorization.id)))} type="submit">{busy ? 'Đang xử lý…' : otpPage ? 'Verify Account' : page === 'forgot' ? 'Submit' : ['reset-link'].includes(page) ? 'Reset Password' : page === 'onboarding' ? 'Continue' : page === 'profile' ? 'Save Changes' : page === 'login' ? 'Sign In' : page === 'google-link' ? 'Xác nhận liên kết' : page === 'change-password' ? 'Update Password' : page === 'delete-account' ? 'Permanently delete account' : page === 'unlink-google' ? 'Disconnect Google and sign out' : page === 'change-email-mailbox' ? 'Send security link' : page === 'change-email-authorize' ? 'Send verification link' : page === 'change-email' ? 'Send verification link' : page === 'change-email-verify' ? 'Confirm and update email' : page === 'register' ? 'Create Free Account' : title}</Button>
              {otpPage && <>
                <Button variant="secondary" type="button" disabled={busy} onClick={checkRegistration}>I've Verified My Account</Button>
                <p className="verification-resend">Didn't receive the email? <Button variant="link" type="button" disabled={busy || seconds > 0} onClick={resend}>{seconds > 0 ? 'Resend in ' + seconds + 's' : 'Resend verification code'}</Button></p>
                {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">Open Mailpit (local development)</a>}
                <Button variant="link" type="button" disabled={busy || seconds > 0} onClick={() => { setEmail(challenge?.email || ''); navigate('register'); }}>Start over</Button>
              </>}
              {['login','register'].includes(page) && <><div className="separator">or</div><Button type="button" variant="outline" className="google" disabled={busy} onClick={() => perform(() => startGoogle('login'))}><svg className="google-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5h6.7c3.9-3.6 6-8.8 6-14.8z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.6-4.7l-6.7-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.7v5.2C9.2 39.5 16.1 44 24 44z"/><path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.7a20 20 0 0 0 0 18z"/><path fill="#EA4335" d="M24 11.8c3 0 5.6 1 7.7 3l5.7-5.7A19.3 19.3 0 0 0 24 4C16.1 4 9.2 8.5 5.7 15l6.9 5.2c1.6-4.8 6.1-8.4 11.4-8.4z"/></svg>{page === 'register' ? 'Sign Up with Google' : 'Sign In with Google'}</Button></>}
              {page === 'reset-link' && !linkValid && <Button type="button" variant="link" onClick={() => navigate('forgot')}>Request a new reset link</Button>}
              {page === 'login' && <><Button type="button" variant="link" disabled={busy} onClick={openAccountChooser}>Continue using BDSPro</Button><Button type="button" variant="link" disabled={busy} onClick={() => navigate('forgot')}>Forgot password?</Button><p className="switch">Don’t have an account? <Button type="button" variant="link" disabled={busy} onClick={() => navigate('register')}>Create account</Button></p></>}
              {page === 'register' ? <p className="switch">Already have an account? <Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>Sign in</Button></p> : page !== 'login' && !otpPage && page !== 'onboarding' && <Button type="button" variant="link" disabled={busy} onClick={() => navigate(session && user ? 'account' : 'login')}>Quay lại</Button>}
            </form>
          )}
          {!signedInWorkspace && localMailbox && page !== 'register' && <p className="local-note">Chỉ dùng môi trường local. Không nhập mật khẩu production hoặc chia sẻ token phiên.</p>}
        </div>
  );
  return (
    <main className={signedInWorkspace?'signed-in-app':'shell'}>
      {signedInWorkspace ? <WorkspaceLayout page={page} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigateWorkspace}
        logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>{pageContent}</WorkspaceLayout> : <>
        <header className="auth-header" inert={Boolean(expired)}>
          <div className="brand"><span className="brand-mark" aria-hidden="true">B</span> BDSPro</div>
          {localMailbox && <span className="version">LOCAL DEVELOPMENT</span>}
        </header>
        <section className="panel" inert={Boolean(expired)}>{pageContent}</section>
        <footer className="auth-footer" inert={Boolean(expired)}>
          <span>BDSPro</span>
          <div className="system"><span className={'dot ' + health}></span> Backend {health === 'ready' ? 'ready' : health === 'checking' ? 'checking' : 'unavailable'}</div>
          {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">Open Mailpit</a>}
        </footer>
      </>}
      {expired && <div className="session-overlay"><section className="session-dialog" role="alertdialog" aria-modal="true" aria-labelledby="expired-title">
        <h3 id="expired-title">Session Expired</h3>
        <p>{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
        <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
        <div className="dialog-actions"><Button type="button" variant="secondary" onClick={() => { setExpired(null); navigate('continue'); }}>Sign Out</Button><Button type="button" autoFocus variant="primary" onClick={() => { setEmail(expired.reason === 'email_changed' ? '' : expired.user.email); setExpired(null); navigate('login'); }}>Sign In</Button></div>
      </section></div>}
    </main>
  );
}

