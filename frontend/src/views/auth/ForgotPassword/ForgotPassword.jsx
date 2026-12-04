import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useAuth } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { usePasswordReset } from '~/app/authentication/context.js';
import { useResources } from '~/core/i18n/index.js';
import { InputField } from '~/components/ui/Input';
import { Form, FormActions } from '~/components/ui/Form';
import { recoveryRules } from '~/core/validation/identity.js';
import { useFormValidation } from '~/hooks/useFormValidation.js';

export default function ForgotPassword() {
  const heading = usePageCopy();
  const { backToAccount } = useNavigation();
  const { busy } = useOperation();
  const { email, setEmail } = useAuth();
  const recovery = usePasswordReset();
  const copy = useResources('auth', 'ForgotPassword');
  const form = useFormValidation({ email }, recoveryRules);

  function submit(event) {
    event.preventDefault();
    if (!busy && form.validate()) return recovery.request(event);
  }

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField name="email" required type="email" autoComplete="email" label={copy.email} value={email}
      {...form.field('email', event => setEmail(event.target.value))} disabled={busy}/>
    <FormActions submitLabel={copy.submit} busy={busy} onBack={backToAccount}/>
  </Form>
    </>
  );
}
