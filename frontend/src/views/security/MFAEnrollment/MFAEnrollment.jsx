import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/session-store.js';
import MFAEnrollmentContent from './MFAEnrollmentContent.jsx';

export default function MFAEnrollment() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { selection, selectionKey, user } = useSession();
  const { verifyCandidates } = useSessionActions();
  const { busy, perform } = useOperation();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <MFAEnrollmentContent key={selectionKey} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} perform={perform}
              activated={() => { publishSessionChange(); void verifyCandidates(); }}
              back={() => { navigate(routePrivate.mfaSettings.id); }} />
    </>
  );
}
