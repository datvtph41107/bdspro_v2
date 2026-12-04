import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useEmailVerification } from '~/app/authentication/context.js';
import ChangeEmailForm from '~/views/account/ChangeEmail/ChangeEmailForm.jsx';

export default function MailboxChangeEmail() {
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
