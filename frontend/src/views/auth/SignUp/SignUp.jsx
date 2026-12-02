import styles from './SignUp.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button, Input } from '../../../components/ui/index.jsx';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';

export default function SignUp({busy, fieldError, email, onEmailChange, username, onUsernameChange, password, onPasswordChange, showPassword, togglePassword, staySignedIn, onStaySignedInChange, submit, signIn, google}) {
  const resources=useResources(),common=resources.common,copy=resources.auth.SignUp;
  return <form onSubmit={submit} className="stack">
    <AccountEmailField label={copy.work_email} email={email} onChange={onEmailChange} fieldError={fieldError} signIn={signIn}/>
    <label>{copy.username}<Input name="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" value={username} onChange={onUsernameChange}/><small>{copy.3_32_letters_digits_or}</small></label>
    <div className="signup-password">
      <div className={styles.passwordHeading}><label htmlFor="signup-password">{common.password}</label><Button type="button" variant="link" className="password-toggle" aria-controls="signup-password" aria-pressed={showPassword} onClick={togglePassword}>{showPassword?'Hide':'Show'}</Button></div>
      <Input id="signup-password" name="password" required type={showPassword?'text':'password'} minLength={15} maxLength={256} autoComplete="new-password" value={password} onChange={onPasswordChange}/>
    </div>
    <label className="choice-label"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
    <small>{copy.stay_signed_in_applies_to}</small>
    <Button disabled={busy} type="submit">{busy?common.busy:copy.create_free_account}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_up_with_google}</GoogleSignInButton>
    <p className={styles.switch}>{copy.already_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={signIn}>{common.signIn}</Button></p>
  </form>;
}
