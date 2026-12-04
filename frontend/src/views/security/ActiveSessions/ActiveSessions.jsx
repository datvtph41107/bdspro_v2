import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession } from '~/redux/hooks.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import ActiveSessionsContent from './ActiveSessionsContent.jsx';

export default function ActiveSessions() {
  const heading = usePageCopy();
  const { selectionKey, user } = useSession();
  const { revokeAction } = useSessionActions();
  const { busy } = useOperation();
  const read = useAccountRead({
    reader: async () => (await import('~/services/sessionService.js')).sessionService.sessions,
    enabled: Boolean(user),
  });
  const activeSessions = read.data?.sessions ?? null;
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ReadFailure failure={read.failure}/><ActiveSessionsContent key={selectionKey} sessions={activeSessions} busy={busy} loading={read.loading} refresh={read.refresh}
              revoke={id => { if (read.isReady() && activeSessions?.some(item => item.id === id && !item.current)) return revokeAction('one', id, read.refresh, read.isReady); }}
              revokeOthers={() => { if (read.isReady() && activeSessions?.some(item => !item.current)) return revokeAction('others', null, read.refresh, read.isReady); }}
              revokeAll={() => { if (read.isReady() && activeSessions?.length) return revokeAction('all', null, read.refresh, read.isReady); }}
              />
    </>
  );
}
