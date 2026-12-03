import React from 'react';
import { useNavigation, useSession, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/session-store.js';
import MFAManagementContent from './MFAManagementContent.jsx';

export default function MFAManagement() {
  const { page, navigate } = useNavigation();
  const { selection, selectionKey, user, verifyCandidates, afterMFADisabled } = useSession();
  const { busy, perform } = useOperation();
  return (
    <MFAManagementContent key={selectionKey+':'+page} sessionId={selection.id} action={page === 'mfa-disable' ? 'disable' : 'regenerate'}
              email={user?.email || selection.user.email} busy={busy} perform={perform}
              regenerated={() => { publishSessionChange(); void verifyCandidates(); }}
              disabled={() => afterMFADisabled(selection)}
              back={() => { navigate('mfa-settings'); }} />
  );
}
