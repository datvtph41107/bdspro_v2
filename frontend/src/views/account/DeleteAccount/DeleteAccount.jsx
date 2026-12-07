import { selectBusy } from '~/redux/slices/operation.slice.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic, routePrivate } from '~/config/routes.config.ts';
import React, { useState } from 'react';
import { staleOperation } from '~/hooks/useAction.ts';
import { useRouteAction } from '~/hooks/useRouteAction.ts';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useAppDispatch, useSession, useAppSelector } from '~/redux/hooks.ts';
import { setEmail as setAuthenticationEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '../../../core/i18n/index.js';
import { deleteAccountRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function DeleteAccount() {
  const heading = usePageCopy();
  const { navigate, backToAccount } = useNavigationActions();
  const { user } = useSession();
  const { onAccountDeleted } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const dispatch = useAppDispatch();
  const stepUp = useSensitiveAction();
  const run = useRouteAction();
  const deleteAccount = input => run(async ({record, current}) => {
    if (!user?.hasPassword) throw new Error('password_not_set');
    try {
      const { submitAccountDeletion } = await import('~/app/actions/accountActions.ts');
      if (!current()) return staleOperation;
      await submitAccountDeletion(record, input, stepUp.proof.body());
      await onAccountDeleted(record, current);
    } finally {
      if (current()) stepUp.proof.clearCode();
    }
  });
  function forgot() {
    navigate(routePublic.forgotPassword.id);
    dispatch(setAuthenticationEmail(user?.email || ''));
  }

  const copy = useResources($ => $.account.DeleteAccount);
  const common = useResources($ => $.common);
  const [currentPassword, setCurrentPassword] = useState('');
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const form = useFormValidation({ currentPassword, email, currentEmail: user?.email }, deleteAccountRules);

  const allowed = Boolean(user?.hasPassword && confirmed && !stepUp.disabled);

  async function submit(event) {
    event.preventDefault();
    if (busy || !allowed || !form.validate(event.currentTarget)) return;
    try {
      await deleteAccount({ currentPassword, email, confirmed });
    } finally {
      setCurrentPassword('');
    }
  }

  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <p>{copy.account}{user?.email}{copy.this_permanently_deletes_your_profile}</p>
    {!user?.hasPassword ? <>
      <p>{copy.set_a_bdspro_password_before}</p>
      <Button type="button" variant="secondary" disabled={busy} onClick={forgot}>{copy.set_password}</Button>
    </> : <>
      <InputField label={common.currentPassword} required type="password" autoComplete="current-password" disabled={busy} {...form.field('currentPassword', e=>setCurrentPassword(e.target.value))}/>
      <InputField label={copy.type_your_email_to_confirm} required type="email" disabled={busy} {...form.field('email', e=>setEmail(e.target.value))}/>
      <label className="choice-label"><Checkbox checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />{copy.i_understand_this_cannot_be}</label>
      <Button type="button" variant="secondary" disabled={busy} onClick={() => navigate(routePrivate.workspaces.id)}>{copy.review_teams_and_workspaces}</Button>
      {stepUp.fields}
    </>}
    <FormActions submitLabel={copy.permanently_delete_account} variant="danger" busy={busy} disabled={!allowed} onBack={backToAccount}/>
    </Form>
  </>;
}
