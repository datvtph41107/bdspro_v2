import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/session-store.js';
import MFAManagementContent from './MFAManagementContent.jsx';

export default function MFAManagement() {
  const heading = usePageCopy();
  const { page, navigate } = useNavigation();
  const { selection, selectionKey, user } = useSession();
  const { verifyCandidates, afterMFADisabled } = useSessionActions();
  const { busy, perform } = useOperation();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <MFAManagementContent key={selectionKey+':'+page} sessionId={selection.id} action={page === routePrivate.mfaDisable.id ? 'disable' : 'regenerate'}
              email={user?.email || selection.user.email} busy={busy} perform={perform}
              regenerated={() => { publishSessionChange(); void verifyCandidates(); }}
              disabled={() => afterMFADisabled(selection)}
              back={() => { navigate(routePrivate.mfaSettings.id); }} />
    </>
  );
}
