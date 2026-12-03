import styles from './SignUp.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { emailIssue, usernameIssue, passwordIssue, registrationErrorFields } from '../validation.js';

export default function SignUp({busy, fieldError, clearFieldError, email, onEmailChange, staySignedIn, onStaySignedInChange, register, signIn, google}) {
  const { common, auth } = useResources();
  const copy = auth.SignUp, validation = auth.validation;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const issues = { email: emailIssue(email), username: usernameIssue(username), password: passwordIssue(password, true) };
  const touch = field => setTouched(previous => previous[field] ? previous : { ...previous, [field]: true });
  function error(field) {
    if (touched[field] && issues[field]) return validation[issues[field]];
    if (registrationErrorFields[fieldError] === field) return validation[fieldError];
    return '';
  }
  const emailError = error('email'), usernameError = error('username'), passwordError = error('password');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setTouched({ email: true, username: true, password: true });
    if (Object.values(issues).some(Boolean)) return;
    const result = await register({ username, password });
    if (result?.status === 'completed') setPassword('');
  }

  return <form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <AccountEmailField label={copy.work_email} email={email} error={emailError} busy={busy}
      onBlur={() => touch('email')} onChange={event => { onEmailChange(event); clearFieldError('email'); }}/>
    <div className={styles.usernameField}>
      <label htmlFor="signup-username">{copy.username}</label>
      <Input id="signup-username" name="username" required autoComplete="username" value={username}
        disabled={busy} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? 'signup-username-error' : undefined}
        onBlur={() => touch('username')} onChange={event => { setUsername(event.target.value); clearFieldError('username'); }}/>
      {usernameError && <span className={styles.error} id="signup-username-error" role="alert">{usernameError}</span>}
    </div>
    <NewPasswordField label={common.password} name="password" value={password} busy={busy} reveal
      error={passwordError} showHint={false} onBlur={() => touch('password')}
      onChange={event => { setPassword(event.target.value); clearFieldError('password'); }}/>
    <label className="choice-label"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
    <small>{copy.stay_signed_in_applies_to}</small>
    <Button disabled={busy} type="submit">{busy ? common.busy : copy.create_free_account}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_up_with_google}</GoogleSignInButton>
    <p className={styles.switch}>{copy.already_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={signIn}>{common.signIn}</Button></p>
  </form>;
}
