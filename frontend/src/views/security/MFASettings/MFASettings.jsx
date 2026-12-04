import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import MFASettingsContent from './MFASettingsContent.jsx';

export default function MFASettings() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { user } = useSession();
  const { busy } = useOperation();
  const read = useAccountRead({
    reader: async () => (await import('~/services/mfaService.js')).mfaService.mfaStatus,
    enabled: Boolean(user),
  });
  const mfaStatus = read.data;
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ReadFailure failure={read.failure}/><MFASettingsContent status={mfaStatus} busy={busy} loading={read.loading} refresh={read.refresh}
              enroll={() => { if (read.isReady() && mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled) navigate(routePrivate.mfaEnrollment.id); }}
              regenerate={() => { if (read.isReady() && mfaStatus?.managementAvailable === true) navigate(routePrivate.mfaRegenerate.id); }}
              disable={() => { if (read.isReady() && mfaStatus?.managementAvailable === true) navigate(routePrivate.mfaDisable.id); }}
              back={() => { navigate(routePrivate.account.id); }} />
    </>
  );
}
