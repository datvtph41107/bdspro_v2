import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession, useSessionActions, useOperation } from '~/app/context.js';
import ActiveSessionsContent from './ActiveSessionsContent.jsx';

export default function ActiveSessions() {
  const { selectionKey, user } = useSession();
  const { revokeAction } = useSessionActions();
  const { busy } = useOperation();
  const read = useAccountRead({
    reader: async () => (await import('~/services/sessionService.js')).sessionService.sessions,
    enabled: Boolean(user),
  });
  const activeSessions = read.data?.sessions ?? null;
  return (
    <><ReadFailure failure={read.failure}/><ActiveSessionsContent key={selectionKey} sessions={activeSessions} busy={busy} loading={read.loading} refresh={read.refresh}
              revoke={id => { if (read.isReady()) return revokeAction('one', id, read.refresh); }}
              revokeOthers={() => { if (read.isReady()) return revokeAction('others', null, read.refresh); }}
              revokeAll={() => { if (read.isReady()) return revokeAction('all', null, read.refresh); }}
              /></>
  );
}
