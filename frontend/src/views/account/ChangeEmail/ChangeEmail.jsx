import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useEffect } from 'react';
import { useResources } from '~/core/i18n/index.js';
import EmailSent from '~/views/account/EmailSent';
import EmailMailboxSent from '~/views/account/EmailMailboxSent';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useFieldErrors } from '~/redux/hooks.ts';
import { useEmailVerification } from '~/app/authentication/context.js';
import ChangeEmailForm from './ChangeEmailForm.jsx';

export default function ChangeEmail() {
  const { sent } = useEmailVerification();
  const heading = usePageCopy();
  const copy = useResources($ => $.account.EmailVerification);
  const title = sent?.kind === 'mailbox' ? copy.mailboxSentTitle
    : sent?.kind === 'verification' ? copy.verificationSentTitle : heading.title;
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  if (sent?.kind === 'mailbox') return <EmailMailboxSent/>;
  if (sent?.kind === 'verification') return <EmailSent address={sent.address}/>;
  return <ChangeEmailRequest/>;
}

function ChangeEmailRequest() {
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
