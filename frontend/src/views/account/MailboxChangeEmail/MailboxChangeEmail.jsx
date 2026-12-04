import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useSession, useSessionCandidates, useAccount } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useEmailVerification } from '~/app/authentication/context.js';
import { ChangeEmailContent as ChangeEmail } from '~/views/account/ChangeEmail/index.js';

export default function MailboxChangeEmail() {
  const heading = usePageCopy();
  const { page, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { available } = useSessionCandidates();
  const { busy } = useOperation();
  const { newEmail } = useAccount();
  const { changeEmail, emailChangeAuthorization, emailChangeLink } = useEmailVerification();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} emailChangeAuthorization={emailChangeAuthorization} emailChangeLink={emailChangeLink} available={available} busy={busy} changeEmail={changeEmail} back={backToAccount} stepUp={null} stepUpDisabled={false}/>
    </>
  );
}
