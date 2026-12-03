import React from 'react';
import { useNavigation, useSession, useFeedback, useAuth, useClock } from '../../app/context.js';
import { publishSessionChange } from '../../core/session/session-store.js';
import MFAEnrollment from '../../views/security/MFAEnrollment/index.js';

export default function MFAEnrollmentRoute() {
  const { navigate } = useNavigation();
  const { selection, selectionKey, user, verifyCandidates } = useSession();
  const { busy, perform } = useFeedback();
  const { email } = useAuth();
  const { now } = useClock();
  return (
    <MFAEnrollment key={selectionKey} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} now={now} perform={perform}
              activated={() => { publishSessionChange(); void verifyCandidates(); }}
              back={() => { navigate('mfa-settings'); }} />
  );
}
