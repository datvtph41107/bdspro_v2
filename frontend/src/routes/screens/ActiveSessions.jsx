import React from 'react';
import { useAccountRead } from '../../hooks/useAccountRead.js';
import ReadFailure from '../ReadFailure.jsx';
import { useNavigation, useSession, useFeedback } from '../../app/context.js';
import ActiveSessions from '../../views/security/ActiveSessions/index.js';

export default function ActiveSessionsRoute() {
  const { page, pageRef } = useNavigation();
  const { selection, selectionKey, selectedRef, user, checkSelected, revokeAction } = useSession();
  const { busy } = useFeedback();
  const read = useAccountRead({
    reader: async () => (await import('../../services/sessionService.js')).sessionService.sessions,
    page, pageRef, selection, selectedRef, enabled: Boolean(user), onInvalidSession: record => checkSelected(record,true) });
  const activeSessions = read.data?.sessions ?? null;
  return (
    <><ReadFailure failure={read.failure}/><ActiveSessions key={selectionKey} sessions={activeSessions} busy={busy} loading={read.loading} refresh={read.refresh}
              revoke={id => revokeAction('one',id,read.refresh)} revokeOthers={() => revokeAction('others',null,read.refresh)} revokeAll={() => revokeAction('all',null,read.refresh)}
              /></>
  );
}
