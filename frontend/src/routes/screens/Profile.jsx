import React from 'react';
import { useNavigation, useSession, useFeedback, useAccount } from '../../app/context.js';
import Profile from '../../views/account/Profile/index.js';

export default function ProfileRoute() {
  const { page } = useNavigation();
  const { selectionKey, profile } = useSession();
  const { busy } = useFeedback();
  const { saveProfile } = useAccount();
  return (
    <Profile key={page+':'+selectionKey} page={page} profile={profile} busy={busy} saveProfile={saveProfile}/>
  );
}
