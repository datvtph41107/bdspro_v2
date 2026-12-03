import { Form } from '../../../components/ui/Form/index.js';
import styles from './SignUp.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { signUpRules, registrationErrorFields } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function SignUp({busy, fieldError, clearFieldError, email, onEmailChange, staySignedIn, onStaySignedInChange, register, signIn, google}) {
  const { common, auth } = useResources();
  const copy = auth.SignUp;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const serverField = registrationErrorFields[fieldError];
  const form = useFormValidation({ email, username, password }, signUpRules,
    serverField ? { [serverField]: fieldError } : {});


  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!form.validate()) return;
    const result = await register({ username, password });
    if (result?.status === 'completed') setPassword('');
  }

  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField name="email" required type="email" autoComplete="email" label={copy.work_email} value={email} {...form.field('email')} disabled={busy} onChange={event => { onEmailChange(event); clearFieldError('email'); }}/>
    <InputField label={copy.username} name="username" required autoComplete="username" value={username}
      disabled={busy} {...form.field('username')}
      onChange={event => { setUsername(event.target.value); clearFieldError('username'); }}/>
    <NewPasswordField label={common.password} name="password" value={password} busy={busy} reveal
      {...form.field('password')}
      onChange={event => { setPassword(event.target.value); clearFieldError('password'); }}/>
    <label className="choice-label"><Checkbox name="staySignedIn" checked={staySignedIn} disabled={busy} onChange={onStaySignedInChange}/>{copy.stay_signed_in}</label>
    <small>{copy.stay_signed_in_applies_to}</small>
    <Button loading={busy} type="submit">{busy ? common.busy : copy.create_free_account}</Button>
    <GoogleSignInButton busy={busy} onClick={google}>{copy.sign_up_with_google}</GoogleSignInButton>
    <p className={styles.switch}>{copy.already_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={signIn}>{common.signIn}</Button></p>
  </Form>;
}
