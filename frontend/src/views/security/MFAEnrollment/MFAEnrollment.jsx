import React from 'react';
import { useLocalClock } from '~/hooks/useCountdown.js';
import { useNavigation, useSession, useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/session-store.js';
import MFAEnrollmentContent from './MFAEnrollmentContent.jsx';

export default function MFAEnrollment() {
  const { navigate } = useNavigation();
  const { selection, selectionKey, user } = useSession();
  const { verifyCandidates } = useSessionActions();
  const { busy, perform } = useOperation();
  const { now } = useLocalClock(0, true);
  return (
    <MFAEnrollmentContent key={selectionKey} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} now={now} perform={perform}
              activated={() => { publishSessionChange(); void verifyCandidates(); }}
              back={() => { navigate('mfa-settings'); }} />
  );
}
