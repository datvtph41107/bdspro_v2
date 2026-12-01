import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, auth } from './api.js';
import './style.css';

const TOKEN = 'bdspro.local.session';
const OAUTH = 'bdspro.local.google';

function clearStoredSession() {
  sessionStorage.removeItem(TOKEN);
  localStorage.removeItem(TOKEN);
}
const errors = {
  invalid_registration: 'Kiểm tra tên, email và mật khẩu (ít nhất 15 ký tự).',
  invalid_request: 'Dữ liệu không hợp lệ.',
  invalid_proof: 'Email, mã OTP hoặc token không đúng định dạng.',
  email_already_exists: 'Email đã có tài khoản. Hãy đăng nhập hoặc khôi phục mật khẩu.',
  invalid_credentials: 'Thông tin đăng nhập không hợp lệ. Nếu đăng ký Google, hãy thiết lập mật khẩu trước.',
  invalid_or_expired_code: 'OTP sai, hết hạn, đã dùng hoặc không thuộc phiên này.',
  invalid_challenge: 'Phiên xác minh không hợp lệ. Hãy bắt đầu lại sau thời gian chờ.',
  resend_cooldown: 'Chưa đủ thời gian gửi lại mã.',
  reset_already_verified: 'OTP đã được xác minh. Hoàn tất đặt mật khẩu hoặc bắt đầu lại khi proof hết hạn.',
  invalid_or_expired_reset_token: 'Quyền đặt lại mật khẩu không còn hiệu lực.',
  invalid_session: 'Phiên đăng nhập hết hạn. Hãy đăng nhập lại.',
  delivery_failed: 'Gửi email thất bại. Kiểm tra Mailpit và gửi lại sau 60 giây.',
  try_later: 'Quá nhiều yêu cầu. Hãy thử lại sau.',
  google_not_configured: 'Backend chưa cấu hình Google OAuth.',
  account_link_required: 'Email này đã có tài khoản. Đăng nhập bằng mật khẩu rồi liên kết Google.',
  google_email_mismatch: 'Email Google không khớp email tài khoản.',
  google_already_linked: 'Tài khoản Google đã được liên kết.',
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
  if (params.has('error')) return { error: 'Google authentication was cancelled or rejected.' };
  if (!stored || stored.state !== params.get('state') || !params.get('code') ||
      !['login', 'link'].includes(stored.intent) || Date.now() - stored.startedAt > 600000) {
    return { error: 'Phiên Google không hợp lệ hoặc hết hạn. Hãy bắt đầu lại.' };
  }
  return { intent: stored.intent, code: params.get('code'), state: stored.state, browserToken: stored.browserToken, staySignedIn: stored.staySignedIn === true };
}

const initialCallback = readCallback();

function App() {
  const [page, setPage] = useState(initialCallback?.intent === 'link' ? 'google-link' : 'login');
  const [session, setSession] = useState(() => sessionStorage.getItem(TOKEN) || localStorage.getItem(TOKEN) || '');
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(false);
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [resetToken, setResetToken] = useState('');
  const [callback, setCallback] = useState(initialCallback);
  const [notice, setNotice] = useState(initialCallback?.error || '');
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

  useEffect(() => {
    if (!session) return;
    let active = true;
    auth.me(session).then(data => {
      if (!active) return;
      setUser(data);
      if (!initialCallback?.intent) setPage('account');
    }).catch(error => {
      if (!active) return;
      if (error.status === 401) {
        clearStoredSession();
        setSession('');
        setUser(null);
        setPage('login');
      } else setFailure(error.message);
    });
    return () => { active = false; };
  }, [session]);

  // Handle the OAuth login callback once. No StrictMode double invocation.
  useEffect(() => {
    if (initialCallback?.intent === 'login') {
      perform(async () => {
        try { acceptSession(await auth.googleComplete(googleBody(initialCallback)), initialCallback.staySignedIn); }
        finally { setCallback(null); }
      });
    }
  }, []);

  function cooldown(value = 60) {
    setNow(Date.now());
    setUntil(Date.now() + value * 1000);
  }
  function acceptSession(data, persist = false) {
    clearStoredSession();
    (persist ? localStorage : sessionStorage).setItem(TOKEN, data.accessToken);
    setStaySignedIn(false);
    setSession(data.accessToken);
    setUser(data.user);
    clearProof();
    setPage('account');
    setNotice('Đăng nhập thành công.');
  }
  function clearProof() {
    setChallenge(null); setResetToken(''); setPassword(''); setShowPassword(false); setCode(''); setUntil(0);
  }
  function navigate(next) {
    clearProof(); setFailure(''); setNotice(''); setPage(next);
    setStaySignedIn(next === 'register');
  }
  async function perform(fn) {
    if (busy) return;
    setBusy(true); setFailure(''); setNotice('');
    try { await fn(); }
    catch (err) {
      if (err.retryAfter) cooldown(err.retryAfter);
      if (err.status === 401 && err.message === 'invalid_session') {
        clearStoredSession(); setSession(''); setUser(null); setPage('login');
      }
      setFailure((errors[err.message] || err.message || 'Không kết nối được backend.') +
        (err.status ? ' (' + err.status + ')' : ''));
    } finally { setBusy(false); }
  }
  const proof = () => ({ email: challenge.email, browserToken: challenge.browserToken });
  function googleBody(c, currentPassword) {
    return { code: c.code, state: c.state, browserToken: c.browserToken,
      ...(currentPassword === undefined ? {} : { password: currentPassword }) };
  }
  async function startGoogle(intent) {
    const data = await auth.googleStart(intent, intent === 'link' ? session : undefined);
    const url = new URL(data.authorizationUrl);
    if (url.origin !== 'https://accounts.google.com' || !url.searchParams.get('state')) {
      throw new Error('Google authorization URL không hợp lệ.');
    }
    sessionStorage.setItem(OAUTH, JSON.stringify({
      intent, browserToken: data.browserToken, state: url.searchParams.get('state'), startedAt: Date.now(),
      staySignedIn: intent === 'login' && staySignedIn,
    }));
    location.assign(url.href);
  }
  function beginProof(kind, data, address) {
    setChallenge({ kind, email: address, browserToken: data.browserToken });
    setCode(''); setPassword(''); cooldown(data.retryAfter || 60);
    setPage(kind === 'register' ? 'register-code' : 'reset-code');
    setNotice(kind === 'register' ? 'Mã OTP đã được yêu cầu. Mở Mailpit để đọc mã.' :
      'Nếu tài khoản đủ điều kiện, email sẽ được gửi. Nếu không nhận được mã, thử gửi lại hoặc bắt đầu lại sau 60 giây.');
  }
  async function submit(event) {
    event.preventDefault();
    await perform(async () => {
      const address = email.trim().toLowerCase();
      switch (page) {
      case 'register':
        try { beginProof('register', await auth.register({ displayName, email: address, password }), address); }
        catch (err) {
          if (err.status === 503 && err.body?.browserToken) {
            beginProof('register', err.body, address);
          }
          throw err;
        }
        break;
      case 'login':
        acceptSession(await auth.login({ email: address, password }), staySignedIn);
        break;
      case 'forgot':
        beginProof('reset', await auth.forgot({ email: address }), address);
        break;
      case 'register-code':
        await auth.verifyRegistration({ ...proof(), code });
        setEmail(challenge.email); clearProof(); setPage('login'); setNotice('Account created. Sign in to continue.');
        break;
      case 'reset-code': {
        const result = await auth.verifyReset({ ...proof(), code });
        setResetToken(result.resetToken); setCode(''); setPage('reset-password');
        break;
      }
      case 'reset-password':
        await auth.reset({ email: challenge.email, resetToken, password });
        clearStoredSession(); setSession(''); setUser(null);
        setEmail(challenge.email); navigate('login'); setNotice('Mật khẩu đã được cập nhật. Các phiên cũ đã bị thu hồi.');
        break;
      case 'google-link':
        if (!callback || !session) throw new Error('Phiên liên kết không hợp lệ.');
        try {
          await auth.googleComplete(googleBody(callback, password), session);
          setNotice('Đã liên kết Google với tài khoản hiện tại.');
        } finally {
          setCallback(null); setPassword(''); setPage(session ? 'account' : 'login');
        }
        break;
      default: break;
      }
    });
  }
  async function resend() {
    await perform(async () => {
      if (seconds > 0 || !challenge) return;
      try {
        const result = await (challenge.kind === 'register' ? auth.resendRegistration(proof()) : auth.resendReset(proof()));
        cooldown(result.retryAfter || 60);
        setCode(''); setNotice('Mã mới đã được gửi. Chỉ sử dụng email OTP mới nhất.');
      } catch (err) {
        if (err.status === 429 || err.status === 503) cooldown(err.retryAfter || 60);
        throw err;
      }
    });
  }
  async function logout() {
    await perform(async () => {
      await auth.logout(session);
      clearStoredSession(); setSession(''); setUser(null); navigate('login');
      setNotice('Đã đăng xuất.');
    });
  }

  const otpPage = page === 'register-code' || page === 'reset-code';
  const titles = {
    login: ['Đăng nhập', 'Truy cập không gian làm việc BDSPro của bạn.'],
    register: ['Create BDSPro account', ''],
    forgot: ['Khôi phục mật khẩu', 'Dùng email để thiết lập hoặc đặt lại mật khẩu.'],
    'register-code': ['Xác minh email', 'Nhập mã 8 chữ số được gửi qua email.'],
    'reset-code': ['Xác minh khôi phục', 'Nhập mã OTP mới nhất từ hộp thư.'],
    'reset-password': ['Thiết lập mật khẩu', 'Tạo mật khẩu mới cho tài khoản hiện có.'],
    'google-link': ['Xác nhận liên kết Google', 'Nhập mật khẩu BDSPro hiện tại để hoàn tất.'],
    account: ['Tài khoản của bạn', 'Quản lý phiên đăng nhập và phương thức xác thực.'],
  };
  const [title, subtitle] = titles[page];
  return (
    <main className="shell">
      <aside className="intro">
        <div className="brand"><span className="brand-mark">B</span> BDSPro <span className="version">LOCAL / AUTH</span></div>
        <div className="intro-copy">
          <p className="eyebrow">DEVELOPMENT WORKSPACE</p>
          <h1>Một tài khoản.<br />Nhiều cách đăng nhập.</h1>
          <p>Kiểm chứng vòng đời xác thực bằng Email, Google và Mailpit trên cùng một backend.</p>
          <div className="system"><span className={'dot ' + health}></span> Backend {health === 'ready' ? 'sẵn sàng' : health === 'checking' ? 'đang kiểm tra' : 'chưa sẵn sàng'}</div>
          <a href="http://localhost:8025" target="_blank" rel="noreferrer">Mở hộp thư Mailpit ↗</a>
        </div>
        <footer>Go · PostgreSQL · SMTP · React</footer>
      </aside>
      <section className="panel">
        <div className={page === 'register' ? 'auth-card signup-card' : 'auth-card'}>
          {page !== 'register' && <p className="eyebrow">BDSPro Identity</p>}
          <h2>{title}</h2>{subtitle && <p className="subtitle">{subtitle}</p>}
          {notice && <div className="notice" role="status">{notice}</div>}
          {failure && <div className="error" role="alert">{failure}</div>}
          {page === 'account' ? (
            <div className="stack">
              {user ? <dl><dt>Người dùng</dt><dd>{user.displayName}</dd><dt>Email</dt><dd>{user.email}</dd><dt>ID</dt><dd>{user.id}</dd><dt>Xác minh email</dt><dd>{user.emailVerified ? 'Đã xác minh' : 'Chưa xác minh'}</dd></dl> : <p>Đang tải tài khoản...</p>}
              <button disabled={busy || !session} className="secondary" onClick={() => perform(() => startGoogle('link'))}>Liên kết Google</button>
              <button disabled={busy} className="secondary" onClick={() => { setEmail(user?.email || ''); navigate('forgot'); }}>Thiết lập / đặt lại mật khẩu</button>
              <button disabled={busy} onClick={() => perform(async () => { setUser(await auth.me(session)); setNotice('Phiên đăng nhập hợp lệ.'); })}>Kiểm tra phiên (/me)</button>
              <button disabled={busy} className="danger" onClick={logout}>Đăng xuất</button>
            </div>
          ) : (
            <form onSubmit={submit} className="stack">
              {['register', 'login', 'forgot'].includes(page) && <label>{page === 'register' ? 'Work email' : 'Email'}<input name="email" required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>}
              {page === 'register' && <label>Username<input name="username" required maxLength={100} autoComplete="username" value={displayName} onChange={e => setDisplayName(e.target.value)} /></label>}
              {otpPage && <><p className="identity">{challenge?.email}</p><label>Mã OTP<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /></label></>}
              {page === 'register' ? (
                <div className="signup-password">
                  <div className="password-heading"><label htmlFor="signup-password">Password</label><button type="button" className="password-toggle" aria-controls="signup-password" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div>
                  <input id="signup-password" name="password" required type={showPassword ? 'text' : 'password'} minLength={15} maxLength={256} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
              ) : ['login','reset-password','google-link'].includes(page) && <label>{page === 'reset-password' ? 'Mật khẩu mới' : page === 'google-link' ? 'Mật khẩu hiện tại' : 'Mật khẩu'}<input required type="password" minLength={page === 'reset-password' ? 15 : undefined} maxLength={256} autoComplete={page === 'reset-password' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />{page === 'reset-password' && <small>Ít nhất 15 ký tự, tối đa 256 byte.</small>}</label>}
              {['register','login'].includes(page) && <label className="stay-signed-in"><input name="staySignedIn" type="checkbox" checked={staySignedIn} onChange={e => setStaySignedIn(e.target.checked)} />Stay signed in</label>}
              <button disabled={busy || (page === 'google-link' && !session)} type="submit">{busy ? 'Đang xử lý…' : otpPage ? 'Xác minh OTP' : page === 'forgot' ? 'Gửi mã OTP' : page === 'reset-password' ? 'Lưu mật khẩu' : page === 'google-link' ? 'Xác nhận liên kết' : page === 'register' ? 'Create Free Account' : title}</button>
              {otpPage && <><button className="secondary" type="button" disabled={busy || seconds > 0} onClick={resend}>{seconds > 0 ? 'Gửi lại sau ' + seconds + 's' : 'Gửi lại mã OTP'}</button><a href="http://localhost:8025" target="_blank" rel="noreferrer">Đọc mã trong Mailpit ↗</a><button className="link" type="button" disabled={busy || seconds > 0} onClick={() => { setEmail(challenge.email); navigate(challenge.kind === 'register' ? 'register' : 'forgot'); }}>Bắt đầu lại yêu cầu</button></>}
              {['login','register'].includes(page) && <><div className="separator">{page === 'register' ? 'or' : 'hoặc'}</div><button type="button" className="secondary google" disabled={busy} onClick={() => perform(() => startGoogle('login'))}><svg className="google-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5h6.7c3.9-3.6 6-8.8 6-14.8z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.6-4.7l-6.7-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.7v5.2C9.2 39.5 16.1 44 24 44z"/><path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.7a20 20 0 0 0 0 18z"/><path fill="#EA4335" d="M24 11.8c3 0 5.6 1 7.7 3l5.7-5.7A19.3 19.3 0 0 0 24 4C16.1 4 9.2 8.5 5.7 15l6.9 5.2c1.6-4.8 6.1-8.4 11.4-8.4z"/></svg>{page === 'register' ? 'Sign Up with Google' : 'Tiếp tục với Google'}</button></>}
              {page === 'login' && <><button type="button" className="link" disabled={busy} onClick={() => navigate('forgot')}>Quên / chưa có mật khẩu?</button><p className="switch">Chưa có tài khoản? <button type="button" className="link" disabled={busy} onClick={() => navigate('register')}>Đăng ký</button></p></>}
              {page === 'register' ? <p className="switch">Already have an account? <button type="button" className="link" disabled={busy} onClick={() => navigate('login')}>Sign in</button></p> : page !== 'login' && !otpPage && <button type="button" className="link" disabled={busy} onClick={() => navigate(session && user ? 'account' : 'login')}>Quay lại</button>}
            </form>
          )}
          {page !== 'register' && <p className="local-note">Chỉ dùng môi trường local. Không nhập mật khẩu production hoặc chia sẻ token phiên.</p>}
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
