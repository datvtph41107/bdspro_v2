import React from 'react';
import { useRouteAction } from '../useRouteAction.js';
import { useNavigation, useSession, useFeedback } from '../../app/context.js';
import Profile from '../../views/account/Profile/index.js';

export default function ProfileRoute() {
  const { page } = useNavigation();
  const { selectionKey, profile, onProfileSaved } = useSession();
  const { busy } = useFeedback();
  const run = useRouteAction();
  const saveProfile = input => run(async ({record, current, page: origin}) => {
    const { submitProfile } = await import('../../app/actions/account-actions.js');
    if (!current()) return;
    const data = await submitProfile(record, input, current);
    if (data && current()) return onProfileSaved(record, data, origin);
  });
  return (
    <Profile key={page+':'+selectionKey} page={page} profile={profile} busy={busy} saveProfile={saveProfile}/>
  );
}
