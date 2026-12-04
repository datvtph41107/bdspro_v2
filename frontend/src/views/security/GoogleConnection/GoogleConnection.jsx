import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useGoogleAccount } from '~/app/authentication/context.js';
import GoogleConnectionContent from './GoogleConnectionContent.jsx';

export default function GoogleConnection() {
  const heading = usePageCopy();
  const { page, backToAccount } = useNavigation();
  const { selection, selectionKey, user, session } = useSession();
  const { busy } = useOperation();
  const { changeGoogleConnection } = useGoogleAccount();
  const stepUp = useSensitiveAction();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <GoogleConnectionContent key={page+':'+selectionKey} page={page} user={user} selection={selection} busy={busy} session={session} changeConnection={input => changeGoogleConnection(input, stepUp.proof)} back={backToAccount} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
    </>
  );
}
