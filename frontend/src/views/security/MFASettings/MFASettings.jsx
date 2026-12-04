import { MFAEnrollmentRoute, MFARegenerateRoute, MFADisableRoute, AccountRoute } from '~/routes/pages.js';
import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useNavigation, useSession, useOperation } from '~/app/context.js';
import MFASettingsContent from './MFASettingsContent.jsx';

export default function MFASettings() {
  const { navigate } = useNavigation();
  const { user } = useSession();
  const { busy } = useOperation();
  const read = useAccountRead({
    reader: async () => (await import('~/services/mfaService.js')).mfaService.mfaStatus,
    enabled: Boolean(user),
  });
  const mfaStatus = read.data;
  return (
    <><ReadFailure failure={read.failure}/><MFASettingsContent status={mfaStatus} busy={busy} loading={read.loading} refresh={read.refresh}
              enroll={() => { if (read.isReady() && mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled) navigate(MFAEnrollmentRoute.id); }}
              regenerate={() => { if (read.isReady() && mfaStatus?.managementAvailable === true) navigate(MFARegenerateRoute.id); }}
              disable={() => { if (read.isReady() && mfaStatus?.managementAvailable === true) navigate(MFADisableRoute.id); }}
              back={() => { navigate(AccountRoute.id); }} /></>
  );
}
