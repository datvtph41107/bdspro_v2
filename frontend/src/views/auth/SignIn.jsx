import React from 'react';
import { Button, Input } from '../../components/ui/index.jsx';
import AccountEmailField from './components/AccountEmailField.jsx';
import GoogleSignInButton from './components/GoogleSignInButton.jsx';

export default function SignIn({busy, failure, fieldError, email, onEmailChange, password, onPasswordChange, staySignedIn, onStaySignedInChange, submit, signIn, signUp, forgot, chooseAccount, google}) {
  return <form onSubmit={submit} className="stack">
    {failure && <div className="reset-hint">If you signed up with Google and have not set a BDSPro password, <Button type="button" variant="link" onClick={forgot}>reset your password</Button> first.</div>}
    <AccountEmailField label="Username or email" type="text" autoComplete="username" email={email} onChange={onEmailChange} fieldError={fieldError} signIn={signIn}/>
    <label>Password<Input required type="password" maxLength={256} autoComplete="current-password" value={password} onChange={onPasswordChange}/></label>
    <label className="stay-signed-in"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} onChange={onStaySignedInChange}/>Stay signed in</label>
    <Button disabled={busy} type="submit">{busy?'Đang xử lý…':'Sign In'}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>Sign In with Google</GoogleSignInButton>
    <Button type="button" variant="link" disabled={busy} onClick={chooseAccount}>Continue using BDSPro</Button>
    <Button type="button" variant="link" disabled={busy} onClick={forgot}>Forgot password?</Button>
    <p className="switch">Don’t have an account? <Button type="button" variant="link" disabled={busy} onClick={signUp}>Create account</Button></p>
  </form>;
}
