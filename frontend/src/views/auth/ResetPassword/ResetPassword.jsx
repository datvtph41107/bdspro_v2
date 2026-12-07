import { selectBusy } from '~/redux/slices/operation.slice.ts';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import React, { useState } from 'react';
import { useFieldErrors, useAppSelector } from '~/redux/hooks.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { usePasswordReset } from '~/app/authentication/context.ts';
import { useResources } from '~/core/i18n/index.js';
import { resetPasswordRules } from '~/core/validation/identity.js';
import { useFormValidation } from '~/hooks/useFormValidation.js';
import NewPasswordField from '~/components/security/NewPasswordField';
import { Button } from '~/components/ui/Button';
import { Form, FormActions } from '~/components/ui/Form';

export default function ResetPassword() {
  const heading = usePageCopy();
  const { navigate, backToAccount } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const { serverErrors, clearFieldError } = useFieldErrors();
  const { validation, retry, reset } = usePasswordReset();
  const copy = useResources($ => $.auth.ResetPassword);
  const common = useResources($ => $.common);
  const linkValid = validation === 'valid';
  const [password, setPassword] = useState('');
  const form = useFormValidation({ password }, resetPasswordRules, serverErrors, clearFieldError);

  async function submit(event) {
    event.preventDefault();
    if (busy || !linkValid || !form.validate(event.currentTarget)) return;
    const result = await reset(password);
    if (result?.status === 'completed') setPassword('');
  }

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <NewPasswordField label={common.newPassword} busy={busy || !linkValid}
      {...form.field('password', event => setPassword(event.target.value))} reveal/>
    <FormActions submitLabel={copy.reset_password} busy={busy} disabled={!linkValid} onBack={backToAccount}>
      {validation === 'loading' ? <LoadingIndicator variant="inline" label={common.loading}/>
        : validation === 'unavailable' ? <Button variant="secondary" disabled={busy} onClick={retry}>{common.retry}</Button>
        : validation === 'invalid' ? <Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.forgotPassword.id)}>{copy.request_a_new_reset_link}</Button>
        : null}
    </FormActions>
  </Form>
    </>
  );
}
