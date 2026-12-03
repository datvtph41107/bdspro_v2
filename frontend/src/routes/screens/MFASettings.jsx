import React from 'react';
import { useAccountRead } from '../../hooks/useAccountRead.js';
import ReadFailure from '../ReadFailure.jsx';
import { useNavigation, useSession, useFeedback } from '../../app/context.js';
import MFASettings from '../../views/security/MFASettings/index.js';

export default function MFASettingsRoute() {
  const { page, pageRef, navigate } = useNavigation();
  const { selection, selectedRef, user, checkSelected } = useSession();
  const { busy } = useFeedback();
  const read = useAccountRead({
    reader: async () => (await import('../../services/mfaService.js')).mfaService.mfaStatus,
    page, pageRef, selection, selectedRef, enabled: Boolean(user), onInvalidSession: record => checkSelected(record,true) });
  const mfaStatus = read.data;
  return (
    <><ReadFailure failure={read.failure}/><MFASettings status={mfaStatus} busy={busy} loading={read.loading} refresh={read.refresh}
              enroll={() => { if (mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled && selection) navigate('mfa-enrollment'); }}
              regenerate={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-regenerate'); }}
              disable={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-disable'); }}
              back={() => { navigate('account'); }} /></>
  );
}
