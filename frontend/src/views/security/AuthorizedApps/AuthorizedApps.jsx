import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate, routePublic } from '~/config/routes.config.js';
import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession, useAuth } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useGoogleAccount } from '~/app/authentication/context.js';
import AuthorizedAppsContent from './AuthorizedAppsContent.jsx';

export default function AuthorizedApps() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { selection, user } = useSession();
  const { busy, perform } = useOperation();
  const { setEmail } = useAuth();
  const { startGoogle } = useGoogleAccount();
  const read = useAccountRead({
    reader: async () => (await import('~/services/accountService.js')).accountService.signInMethods,
    enabled: Boolean(user),
  });
  const methods = read.data;
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ReadFailure failure={read.failure}/><AuthorizedAppsContent methods={methods} busy={busy} loading={read.loading} refresh={read.refresh}
              link={() => { if (read.isReady()) return perform(() => startGoogle('link'), undefined, { isCurrent: read.isReady }); }}
              unlink={() => { if (read.isReady()) navigate(routePrivate.googleUnlink.id); }}
              password={configured => { if (!read.isReady()) return; if (configured) navigate(routePrivate.changePassword.id); else { navigate(routePublic.forgotPassword.id); setEmail(user?.email || selection?.user.email || ''); } }}
              />
    </>
  );
}
