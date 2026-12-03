import React from 'react';
import { useNavigation, useSession, useFeedback, useAuth } from '../../app/context.js';
import { publishSessionChange } from '../../core/session/session-store.js';
import MFAManagement from '../../views/security/MFAManagement/index.js';

export default function MFAManagementRoute() {
  const { page, navigate } = useNavigation();
  const { selection, selectionKey, user, verifyCandidates, afterMFADisabled } = useSession();
  const { busy, perform } = useFeedback();
  const { email } = useAuth();
  return (
    <MFAManagement key={selectionKey+':'+page} sessionId={selection.id} action={page === 'mfa-disable' ? 'disable' : 'regenerate'}
              email={user?.email || selection.user.email} busy={busy} perform={perform}
              regenerated={() => { publishSessionChange(); void verifyCandidates(); }}
              disabled={() => afterMFADisabled(selection)}
              back={() => { navigate('mfa-settings'); }} />
  );
}
