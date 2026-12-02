import React from 'react';
import { Button, Input } from '../../components/ui/index.jsx';
import AccountEmailField from './components/AccountEmailField.jsx';
import GoogleSignInButton from './components/GoogleSignInButton.jsx';

export default function SignUp({busy, fieldError, email, onEmailChange, username, onUsernameChange, password, onPasswordChange, showPassword, togglePassword, staySignedIn, onStaySignedInChange, submit, signIn, google}) {
  return <form onSubmit={submit} className="stack">
    <AccountEmailField label="Work email" email={email} onChange={onEmailChange} fieldError={fieldError} signIn={signIn}/>
    <label>Username<Input name="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" value={username} onChange={onUsernameChange}/><small>3–32 letters, digits or underscores. Start with a letter or digit.</small></label>
    <div className="signup-password">
      <div className="password-heading"><label htmlFor="signup-password">Password</label><Button type="button" variant="link" className="password-toggle" aria-controls="signup-password" aria-pressed={showPassword} onClick={togglePassword}>{showPassword?'Hide':'Show'}</Button></div>
      <Input id="signup-password" name="password" required type={showPassword?'text':'password'} minLength={15} maxLength={256} autoComplete="new-password" value={password} onChange={onPasswordChange}/>
    </div>
    <label className="stay-signed-in"><Input name="staySignedIn" type="checkbox" checked={staySignedIn} onChange={onStaySignedInChange}/>Stay signed in</label>
    <small>Stay signed in applies to Google sign-up here. After email verification, choose your session preference when you sign in.</small>
    <Button disabled={busy} type="submit">{busy?'Đang xử lý…':'Create Free Account'}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>Sign Up with Google</GoogleSignInButton>
    <p className="switch">Already have an account? <Button type="button" variant="link" disabled={busy} onClick={signIn}>Sign in</Button></p>
  </form>;
}
