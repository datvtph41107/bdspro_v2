import { Form } from '../../../components/ui/Form/index.js';
import styles from './SignIn.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { signInRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function SignIn({busy, email, onEmailChange, clearCredentialError, staySignedIn, onStaySignedInChange, signInWithPassword, forgot, google}) {
  const { common, auth } = useResources();
  const copy = auth.SignIn, validation = auth.validation;
  const [password, setPassword] = useState('');
  const form = useFormValidation({ email, password }, signInRules);
  const error = name => validation[form.issue(name)] || '';

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    clearCredentialError();
    if (!form.validate()) return;
    const result = await signInWithPassword(password);
    if (result?.status === 'completed') setPassword('');
  }

  return <Form noValidate onSubmit={submit} className={`stack ${styles.form}`} aria-busy={busy}>
    <AccountEmailField label={copy.username_or_email} type="text" autoComplete="username" email={email}
      error={error('email')} onBlur={() => form.touch('email')} busy={busy}
      onChange={event => { onEmailChange(event); clearCredentialError(); }}/>
    <InputField label={common.password} name="password" required type="password" autoComplete="current-password"
      value={password} disabled={busy} error={error('password')}
      onBlur={() => form.touch('password')}
      onChange={event => { setPassword(event.target.value); clearCredentialError(); }}/>
    <div className={styles.options}>
      <label className="choice-label"><Checkbox name="staySignedIn" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
      <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_password}</Button>
    </div>
    {busy && <div className={styles.verifying} role="status"><span className={styles.spinner} aria-hidden="true"/>{copy.verifying}</div>}
    <Button disabled={busy} type="submit">{busy ? common.busy : copy.sign_in}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_in_with_google}</GoogleSignInButton>
  </Form>;
}
