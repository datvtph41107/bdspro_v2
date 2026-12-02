import styles from './SignIn.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button, Input } from '../../../components/ui/index.jsx';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';

export default function SignIn({busy, failure, email, onEmailChange, staySignedIn, onStaySignedInChange, signInWithPassword, signUp, forgot, chooseAccount, google}) {
  const resources=useResources(),common=resources.common,copy=resources.auth.SignIn;
  const [password,setPassword]=useState('');
  async function submit(event){event.preventDefault();if(busy||!email.trim()||!password)return;try{await signInWithPassword(password)}finally{setPassword('')}}
  return <form onSubmit={submit} className="stack" aria-busy={busy}>
    {failure?.key === 'errors.invalid_credentials' && <div className={styles.resetHint}>{copy.if_you_signed_up_with}<Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.reset_your_password}</Button>{copy.first}</div>}
    <AccountEmailField label={copy.username_or_email} type="text" autoComplete="username" email={email} onChange={onEmailChange} busy={busy}/>
    <label>{common.password}<Input required type="password" maxLength={256} autoComplete="current-password" value={password} disabled={busy} onChange={e=>setPassword(e.target.value)}/></label>
    <div className={styles.options}>
      <label className="choice-label"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
      <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_password}</Button>
    </div>
    <Button disabled={busy||!email.trim()||!password} type="submit">{busy?common.busy:copy.sign_in}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_in_with_google}</GoogleSignInButton>
    <Button type="button" variant="link" disabled={busy} onClick={chooseAccount}>{copy.continue_using_bdspro}</Button>
    <p className={styles.switch}>{copy.don_t_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={signUp}>{copy.create_account}</Button></p>
  </form>;
}
