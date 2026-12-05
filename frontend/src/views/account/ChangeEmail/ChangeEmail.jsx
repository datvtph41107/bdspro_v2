import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useFieldErrors } from '~/redux/hooks.ts';
import { useEmailVerification } from '~/app/authentication/context.js';
import ChangeEmailForm from './ChangeEmailForm.jsx';

export default function ChangeEmail() {
  const heading = usePageCopy();
  const { serverErrors, clearFieldError } = useFieldErrors();
  const { changeEmail } = useEmailVerification();
  const stepUp = useSensitiveAction();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ChangeEmailForm
        changeEmail={input => changeEmail(input, stepUp.proof)}
        stepUp={stepUp.fields}
        stepUpDisabled={stepUp.disabled}
        serverErrors={serverErrors}
        clearFieldError={clearFieldError}
      />
    </>
  );
}
