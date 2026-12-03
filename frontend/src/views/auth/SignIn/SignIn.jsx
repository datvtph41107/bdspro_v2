import styles from './SignIn.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { identifierIssue, passwordIssue } from '../validation.js';

export default function SignIn({busy, email, onEmailChange, clearCredentialError, staySignedIn, onStaySignedInChange, signInWithPassword, forgot, google}) {
  const { common, auth } = useResources();
  const copy = auth.SignIn, validation = auth.validation;
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const issues = { email: identifierIssue(email), password: passwordIssue(password) };
  const touch = field => setTouched(previous => previous[field] ? previous : { ...previous, [field]: true });
  const emailError = touched.email && issues.email ? validation[issues.email] : '';
  const passwordError = touched.password && issues.password ? validation[issues.password] : '';

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setTouched({ email: true, password: true });
    clearCredentialError();
    if (issues.email || issues.password) return;
    const result = await signInWithPassword(password);
    if (result?.status === 'completed') setPassword('');
  }

  return <form noValidate onSubmit={submit} className={`stack ${styles.form}`} aria-busy={busy}>
    <AccountEmailField label={copy.username_or_email} type="text" autoComplete="username" email={email}
      error={emailError} onBlur={() => touch('email')} busy={busy}
      onChange={event => { onEmailChange(event); clearCredentialError(); }}/>
    <div className={styles.field}>
      <label htmlFor="signin-password">{common.password}</label>
      <Input id="signin-password" required type="password" autoComplete="current-password"
        value={password} disabled={busy} aria-invalid={Boolean(passwordError)}
        aria-describedby={passwordError ? 'signin-password-error' : undefined}
        onBlur={() => touch('password')}
        onChange={event => { setPassword(event.target.value); clearCredentialError(); }}/>
      {passwordError && <span id="signin-password-error" className={styles.error} role="alert">{passwordError}</span>}
    </div>
    <div className={styles.options}>
      <label className="choice-label"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
      <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_password}</Button>
    </div>
    {busy && <div className={styles.verifying} role="status"><span className={styles.spinner} aria-hidden="true"/>{copy.verifying}</div>}
    <Button disabled={busy} type="submit">{busy ? common.busy : copy.sign_in}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_in_with_google}</GoogleSignInButton>
  </form>;
}
