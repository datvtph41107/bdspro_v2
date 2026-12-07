import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useEffect } from 'react';
import RecoverySent from '~/views/auth/RecoverySent';
import { useDispatch, useSelector } from 'react-redux';
import { selectEmail, setEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { usePasswordReset } from '~/app/authentication/context.ts';
import { useResources } from '~/core/i18n/index.js';
import { InputField } from '~/components/ui/Input';
import { Form, FormActions } from '~/components/ui/Form';
import { recoveryRules } from '~/core/validation/identity.js';
import { useFormValidation } from '~/hooks/useFormValidation.js';

export default function ForgotPassword() {
  const { sentAddress } = usePasswordReset();
  const title = useResources($ => sentAddress ? $.auth.RecoverySent.title : $.routes.forgot.title);
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  return sentAddress ? <RecoverySent email={sentAddress}/> : <RecoveryForm/>;
}

function RecoveryForm() {
  const heading = usePageCopy();
  const { backToAccount } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const email = useSelector(selectEmail);
  const dispatch = useDispatch();
  const recovery = usePasswordReset();
  const copy = useResources($ => $.auth.ForgotPassword);
  const form = useFormValidation({ email }, recoveryRules);

  function submit(event) {
    event.preventDefault();
    if (!busy && form.validate(event.currentTarget)) return recovery.request(event);
  }

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField required type="email" autoComplete="email" label={copy.email}
      {...form.field('email', event => dispatch(setEmail(event.target.value)))} disabled={busy}/>
    <FormActions submitLabel={copy.submit} busy={busy} onBack={backToAccount}/>
  </Form>
    </>
  );
}
