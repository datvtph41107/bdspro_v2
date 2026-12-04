import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useNavigation, useSession, useOperation, useAuth } from '~/app/context.js';
import { useGoogleFlow } from '~/app/flows/context.js';
import AuthorizedAppsContent from './AuthorizedAppsContent.jsx';

export default function AuthorizedApps() {
  const { navigate } = useNavigation();
  const { selection, user } = useSession();
  const { busy, perform } = useOperation();
  const { setEmail } = useAuth();
  const { startGoogle } = useGoogleFlow();
  const read = useAccountRead({
    reader: async () => (await import('~/services/accountService.js')).accountService.signInMethods,
    enabled: Boolean(user),
  });
  const methods = read.data;
  return (
    <><ReadFailure failure={read.failure}/><AuthorizedAppsContent methods={methods} busy={busy} loading={read.loading} refresh={read.refresh}
              link={() => { if (read.isReady()) return perform(() => startGoogle('link'), undefined, { isCurrent: read.isReady }); }}
              unlink={() => { if (read.isReady()) navigate('unlink-google'); }}
              password={configured => { if (!read.isReady()) return; if (configured) navigate('change-password'); else { navigate('forgot'); setEmail(user?.email || selection?.user.email || ''); } }}
              /></>
  );
}
