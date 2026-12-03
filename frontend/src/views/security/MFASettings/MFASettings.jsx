import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useNavigation, useSession, useFeedback } from '~/app/context.js';
import MFASettingsContent from './MFASettingsContent.jsx';

export default function MFASettings() {
  const { page, pageRef, navigate } = useNavigation();
  const { selection, selectedRef, user, checkSelected } = useSession();
  const { busy } = useFeedback();
  const read = useAccountRead({
    reader: async () => (await import('~/services/mfaService.js')).mfaService.mfaStatus,
    page, pageRef, selection, selectedRef, enabled: Boolean(user), onInvalidSession: record => checkSelected(record,true) });
  const mfaStatus = read.data;
  return (
    <><ReadFailure failure={read.failure}/><MFASettingsContent status={mfaStatus} busy={busy} loading={read.loading} refresh={read.refresh}
              enroll={() => { if (mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled && selection) navigate('mfa-enrollment'); }}
              regenerate={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-regenerate'); }}
              disable={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-disable'); }}
              back={() => { navigate('account'); }} /></>
  );
}
