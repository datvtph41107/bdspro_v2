import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic, routePrivate } from '~/config/routes.config.ts';
import { useDispatch } from 'react-redux';
import { useAuth } from '~/redux/hooks.ts';
import { clearFailure } from '~/redux/slices/operation.slice.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { useOperation } from '~/app/context.js';
import { useAuthentication } from '~/app/authentication/context.ts';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import styles from './SignIn.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React, { useEffect, useState } from 'react';
import MFALogin from '~/views/auth/MFALogin';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import GoogleSignInButton from '../components/GoogleSignInButton/index.js';
import { signInRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function SignIn() {
  const { mfaLogin } = useAuthentication();
  const {page} = useNavigation();
  const title = useResources($ => mfaLogin ? $.auth.MFALogin.title : $.routes[page].title);
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  return mfaLogin ? <MFALogin/> : <SignInForm/>;
}

function SignInForm() {
  const heading = usePageCopy();
  const { page, navigate } = useNavigation();
  const switching = page === routePrivate.switchAccount.id;
  const { busy, perform } = useOperation();
  const dispatch = useDispatch();
  const { email, setEmail, staySignedIn, setStaySignedIn } = useAuth();
  const { signInWithPassword, startGoogle } = useAuthentication();
  const common = useResources($ => $.common);
  const copy = useResources($ => $.auth.SignIn);
  const [password, setPassword] = useState('');
  const form = useFormValidation({ email, password }, signInRules);


  function clearCredentialError() {
    dispatch(clearFailure('errors.invalid_credentials'));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    clearCredentialError();
    if (!form.validate(event.currentTarget)) return;
    const result = await signInWithPassword(password);
    if (result?.status === 'completed') setPassword('');
  }

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      {switching&&<p className={styles.verifying}>{copy.switch_notice}</p>}
      <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField required label={copy.username_or_email} type="text" autoComplete="username"
      disabled={busy} {...form.field('email', event => { setEmail(event.target.value); clearCredentialError(); })}/>
    <InputField label={common.password} required type="password" autoComplete="current-password" disabled={busy} {...form.field('password', event => { setPassword(event.target.value); clearCredentialError(); })}/>
    <div className={styles.options}>
      <label className="choice-label"><Checkbox name="staySignedIn" checked={staySignedIn} disabled={busy} onChange={event => setStaySignedIn(event.target.checked)}/>{common.staySignedIn}</label>
      {!switching&&<Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.forgotPassword.id)}>{copy.forgot_password}</Button>}
    </div>
    {busy && <div className={styles.verifying} role="status">{copy.verifying}</div>}
    <FormActions busy={busy} submitLabel={copy.sign_in}/>
    <GoogleSignInButton busy={busy} onClick={() => perform(() => startGoogle('login'))}>{copy.sign_in_with_google}</GoogleSignInButton>
    {switching&&<Button type="button" variant="link" disabled={busy} onClick={()=>navigate(routePublic.continueAccount.id)}>{copy.backToAccounts}</Button>}
  </Form>
    </>
  );
}
