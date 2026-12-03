import { Form } from '../../../components/ui/Form/index.js';
import styles from './SignUp.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { signUpRules, registrationErrorFields } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function SignUp({busy, fieldError, clearFieldError, email, onEmailChange, staySignedIn, onStaySignedInChange, register, signIn, google}) {
  const { common, auth } = useResources();
  const copy = auth.SignUp, validation = auth.validation;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const serverField = registrationErrorFields[fieldError];
  const form = useFormValidation({ email, username, password }, signUpRules,
    serverField ? { [serverField]: fieldError } : {});
  const error = name => validation[form.issue(name)] || '';

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!form.validate()) return;
    const result = await register({ username, password });
    if (result?.status === 'completed') setPassword('');
  }

  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <AccountEmailField label={copy.work_email} email={email} error={error('email')} busy={busy}
      onBlur={() => form.touch('email')} onChange={event => { onEmailChange(event); clearFieldError('email'); }}/>
    <InputField label={copy.username} name="username" required autoComplete="username" value={username}
      disabled={busy} error={error('username')} onBlur={() => form.touch('username')}
      onChange={event => { setUsername(event.target.value); clearFieldError('username'); }}/>
    <NewPasswordField label={common.password} name="password" value={password} busy={busy} reveal
      error={error('password')} showHint={false} onBlur={() => form.touch('password')}
      onChange={event => { setPassword(event.target.value); clearFieldError('password'); }}/>
    <label className="choice-label"><Checkbox name="staySignedIn" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
    <small>{copy.stay_signed_in_applies_to}</small>
    <Button disabled={busy} type="submit">{busy ? common.busy : copy.create_free_account}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_up_with_google}</GoogleSignInButton>
    <p className={styles.switch}>{copy.already_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={signIn}>{common.signIn}</Button></p>
  </Form>;
}
