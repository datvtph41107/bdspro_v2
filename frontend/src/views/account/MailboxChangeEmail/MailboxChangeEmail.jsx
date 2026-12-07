import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useEffect } from 'react';
import { useResources } from '~/core/i18n/index.js';
import MailboxEmailSent from '~/views/account/MailboxEmailSent';
import { useEmailVerification } from '~/app/authentication/context.ts';
import ChangeEmailForm from '~/views/account/ChangeEmail/ChangeEmailForm.jsx';

export default function MailboxChangeEmail() {
  const { sent } = useEmailVerification();
  const heading = usePageCopy();
  const copy = useResources($ => $.account.EmailVerification);
  const title = sent?.kind === 'verification' ? copy.verificationSentTitle : heading.title;
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  return sent?.kind === 'verification' ? <MailboxEmailSent address={sent.address}/> : <MailboxRequest/>;
}

function MailboxRequest() {
  const heading = usePageCopy();
  const { changeEmail, emailChangeAuthorization, emailChangeLink } = useEmailVerification();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ChangeEmailForm
        changeEmail={changeEmail}
        emailChangeAuthorization={emailChangeAuthorization}
        emailChangeLink={emailChangeLink}
      />
    </>
  );
}
