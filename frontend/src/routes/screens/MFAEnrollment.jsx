import React from 'react';
import { useLocalClock } from '../../hooks/useCountdown.js';
import { useNavigation, useSession, useFeedback } from '../../app/context.js';
import { publishSessionChange } from '../../core/session/session-store.js';
import MFAEnrollment from '../../views/security/MFAEnrollment/index.js';

export default function MFAEnrollmentRoute() {
  const { navigate } = useNavigation();
  const { selection, selectionKey, user, verifyCandidates } = useSession();
  const { busy, perform } = useFeedback();
  const { now } = useLocalClock(0, true);
  return (
    <MFAEnrollment key={selectionKey} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} now={now} perform={perform}
              activated={() => { publishSessionChange(); void verifyCandidates(); }}
              back={() => { navigate('mfa-settings'); }} />
  );
}
