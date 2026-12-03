import styles from './SignUp.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { newPasswordIssue } from '../../../core/security/password.js';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';

export default function SignUp({busy, fieldError, email, onEmailChange, clearUsernameError, staySignedIn, onStaySignedInChange, register, signIn, google}) {
  const resources=useResources(),common=resources.common,copy=resources.auth.SignUp;
  const [username,setUsername]=useState('');
  const [password,setPassword]=useState('');
  const ready=Boolean(email.trim())&&/^[A-Za-z0-9][A-Za-z0-9_]{2,31}$/.test(username)&&!newPasswordIssue(password);
  async function submit(event){event.preventDefault();if(busy||!ready)return;const result=await register({username,password});if(result.status==='completed')setPassword('')}
  const usernameError=['invalid_username','username_already_exists'].includes(fieldError) ? resources.errors[fieldError] : '';
  return <form onSubmit={submit} className="stack" aria-busy={busy}>
    <AccountEmailField label={copy.work_email} email={email} onChange={onEmailChange} fieldError={fieldError} signIn={signIn} busy={busy}/>
    <div className={styles.usernameField}><label htmlFor="signup-username">{copy.username}</label><Input id="signup-username" name="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" value={username} onChange={e=>{setUsername(e.target.value);clearUsernameError()}} disabled={busy} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError?'signup-username-hint signup-username-error':'signup-username-hint'}/><small id="signup-username-hint">{copy.usernameHint}</small>{usernameError&&<span className={styles.error} id="signup-username-error" role="alert">{usernameError}</span>}</div>
    <NewPasswordField label={common.password} name="password" value={password} onChange={e=>setPassword(e.target.value)} busy={busy} reveal/>
    <label className="choice-label"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
    <small>{copy.stay_signed_in_applies_to}</small>
    <Button disabled={busy||!ready} type="submit">{busy?common.busy:copy.create_free_account}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_up_with_google}</GoogleSignInButton>
    <p className={styles.switch}>{copy.already_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={signIn}>{common.signIn}</Button></p>
  </form>;
}
