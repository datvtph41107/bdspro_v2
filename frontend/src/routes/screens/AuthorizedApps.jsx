import React from 'react';
import { useAccountRead } from '../../hooks/useAccountRead.js';
import ReadFailure from '../ReadFailure.jsx';
import { useNavigation, useSession, useFeedback, useAuth } from '../../app/context.js';
import AuthorizedApps from '../../views/security/AuthorizedApps/index.js';

export default function AuthorizedAppsRoute() {
  const { page, pageRef, navigate } = useNavigation();
  const { selection, selectedRef, user, checkSelected } = useSession();
  const { busy, perform } = useFeedback();
  const { setEmail, startGoogle } = useAuth();
  const read = useAccountRead({
    reader: async () => (await import('../../services/accountService.js')).accountService.signInMethods,
    page, pageRef, selection, selectedRef, enabled: Boolean(user), onInvalidSession: record => checkSelected(record,true) });
  const methods = read.data;
  return (
    <><ReadFailure failure={read.failure}/><AuthorizedApps methods={methods} busy={busy} loading={read.loading} refresh={read.refresh}
              link={() => perform(() => startGoogle('link'))} unlink={() => navigate('unlink-google')}
              password={configured => { if (configured) navigate('change-password'); else { navigate('forgot'); setEmail(user?.email || selection?.user.email || ''); } }}
              /></>
  );
}
