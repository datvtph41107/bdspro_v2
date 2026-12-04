import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useSession, useSessionCandidates, useFeedback, useAccount } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useEmailVerification } from '~/app/authentication/context.js';
import ChangeEmailContent from './ChangeEmailContent.jsx';

export default function ChangeEmail() {
  const heading = usePageCopy();
  const { page, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { available } = useSessionCandidates();
  const { busy } = useOperation();
  const { serverErrors, clearFieldError } = useFeedback();
  const { newEmail } = useAccount();
  const { changeEmail } = useEmailVerification();
  const stepUp = useSensitiveAction();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ChangeEmailContent key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} available={available} busy={busy} serverErrors={serverErrors} clearFieldError={clearFieldError} changeEmail={input => changeEmail(input, stepUp.proof)} back={backToAccount} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
    </>
  );
}
