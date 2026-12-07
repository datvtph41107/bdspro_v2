import { selectBusy } from '~/redux/slices/operation.slice.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import React, { useState } from 'react';
import { staleOperation } from '~/hooks/useAction.ts';
import { useRouteAction } from '~/hooks/useRouteAction.ts';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useSession, useFieldErrors, useAppSelector } from '~/redux/hooks.ts';
import { useDispatch } from 'react-redux';
import { setEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '../../../core/i18n/index.js';
import { changePasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function ChangePassword() {
  const heading = usePageCopy();
  const { navigate, backToAccount } = useNavigationActions();
  const { user } = useSession();
  const { onPasswordChanged } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const dispatch = useDispatch();
  const stepUp = useSensitiveAction();
  const run = useRouteAction();
  const { serverErrors, clearFieldError } = useFieldErrors();
  const changePassword = input => run(async ({record, current}) => {
    if (!user?.hasPassword) throw new Error('password_not_set');
    try {
      const { submitPasswordChange } = await import('~/app/actions/accountActions.ts');
      if (!current()) return staleOperation;
      if (await submitPasswordChange(record, input, stepUp.proof.body(), current)) {
        await onPasswordChanged(record, current);
      } else return staleOperation;
    } finally {
      if (current()) stepUp.proof.clearCode();
    }
  }, 'change-password');
  function forgot() {
    navigate(routePublic.forgotPassword.id);
    dispatch(setEmail(user?.email || ''));
  }

  const copy = useResources($ => $.account.ChangePassword);
  const common = useResources($ => $.common);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const form = useFormValidation({ currentPassword, password, confirmPassword }, changePasswordRules, serverErrors, clearFieldError);


  async function submit(event) {
    event.preventDefault();
    if (busy || stepUp.disabled || !user?.hasPassword || !form.validate(event.currentTarget)) return;
    const result = await changePassword({ currentPassword, password, confirmPassword, signOutOthers });
    if (result?.status === 'completed') {
      setCurrentPassword('');
      setPassword('');
      setConfirmPassword('');
      form.reset();
    }
  }

  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <p className="identity">{user?.email}</p>
    <InputField label={common.currentPassword} required type="password" autoComplete="current-password" disabled={busy} {...form.field('currentPassword', e=>setCurrentPassword(e.target.value))}/>
    <NewPasswordField label={common.newPassword} busy={busy} {...form.field('password', e=>setPassword(e.target.value))} reveal/>
    <InputField label={copy.confirm_new_password} required type="password" autoComplete="new-password" disabled={busy} {...form.field('confirmPassword', e=>setConfirmPassword(e.target.value))}/>
    <label className="choice-label"><Checkbox checked={signOutOthers} disabled={busy} onChange={e => setSignOutOthers(e.target.checked)} />{copy.sign_out_from_all_other}</label>
    <small>{copy.your_current_session_will_always}</small>
    <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_current_password}</Button>
    {stepUp.fields}
    <FormActions submitLabel={copy.update_password} busy={busy} disabled={stepUp.disabled || !user?.hasPassword} onBack={backToAccount}/>
    </Form>
  </>;
}
