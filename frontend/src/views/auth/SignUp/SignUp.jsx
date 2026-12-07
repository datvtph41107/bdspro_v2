import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import { useFieldErrors, useAuth } from '~/redux/hooks.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useOperation } from '~/app/context.js';
import { useAuthentication } from '~/app/authentication/context.ts';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import styles from './SignUp.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useEffect, useState } from 'react';
import MFALogin from '~/views/auth/MFALogin';
import RegistrationCode from '~/views/auth/RegistrationCode';
import RegistrationVerified from '~/views/auth/RegistrationVerified';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { signUpRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function SignUp() {
  const { mfaLogin, registration: { stage } } = useAuthentication();
  const title = useResources($ => mfaLogin ? $.auth.MFALogin.title : stage === 'code' ? $.auth.RegistrationCode.title
    : stage === 'verified' ? $.auth.RegistrationVerified.title : $.routes[routePublic.signUp.id].title);
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  if (mfaLogin) return <MFALogin/>;
  if (stage === 'code') return <RegistrationCode/>;
  if (stage === 'verified') return <RegistrationVerified/>;
  return <RegistrationForm/>;
}

function RegistrationForm() {
  const heading = useResources($ => $.routes[routePublic.signUp.id]);
  const { navigate } = useNavigationActions();
  const { busy, perform } = useOperation();
  const { serverErrors, clearFieldError } = useFieldErrors();
  const { email, setEmail, staySignedIn, setStaySignedIn } = useAuth();
  const { register, startGoogle } = useAuthentication();
  const common = useResources($ => $.common);
  const copy = useResources($ => $.auth.SignUp);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const form = useFormValidation({ email, username, password }, signUpRules, serverErrors, clearFieldError);


  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!form.validate(event.currentTarget)) return;
    const result = await register({ username, password });
    if (result?.status === 'completed') setPassword('');
  }

  return (
    <>
      <PageHeading title={heading.title} subtitle={heading.subtitle}
        resourceKey={'routes.' + routePublic.signUp.id} className={styles.heading}/>
      <PageFeedback/>
      <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField required type="email" autoComplete="email" label={copy.work_email} {...form.field('email', event => setEmail(event.target.value))} disabled={busy}/>
    <InputField label={copy.username} required autoComplete="username"
      disabled={busy} {...form.field('username', event => setUsername(event.target.value))}/>
    <NewPasswordField label={common.password} busy={busy} reveal
      {...form.field('password', event => setPassword(event.target.value))}/>
    <label className="choice-label"><Checkbox name="staySignedIn" checked={staySignedIn} disabled={busy} onChange={event => setStaySignedIn(event.target.checked)}/>{common.staySignedIn}</label>
    <small>{copy.stay_signed_in_applies_to}</small>
    <FormActions busy={busy} submitLabel={copy.create_free_account}/>
    <GoogleSignInButton busy={busy} onClick={() => perform(() => startGoogle('login'))}>{copy.sign_up_with_google}</GoogleSignInButton>
    <p className={styles.switch}>{copy.already_have_an_account}<Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.signIn.id)}>{common.signIn}</Button></p>
  </Form>
    </>
  );
}
