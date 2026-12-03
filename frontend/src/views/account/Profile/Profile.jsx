import React from 'react';
import { staleOperation } from '~/hooks/useAction.js';
import { useRouteAction } from '~/routes/useRouteAction.js';
import { useNavigation, useSession, useSessionActions, useFeedback, useOperation } from '~/app/context.js';
import ProfileContent from './ProfileContent.jsx';
import { publicProfileHref } from '~/routes/public.routes.js';

export default function Profile() {
  const { page } = useNavigation();
  const { selectionKey, profile } = useSession();
  const { onProfileSaved } = useSessionActions();
  const { busy } = useOperation();
  const { serverErrors, clearFieldError } = useFeedback();
  const run = useRouteAction();
  const saveProfile = input => run(async ({record, current, page: origin}) => {
    const { submitProfile } = await import('~/app/actions/account-actions.js');
    if (!current()) return staleOperation;
    const data = await submitProfile(record, input, current);
    if (data && current()) return onProfileSaved(record, data, origin);
    return staleOperation;
  }, profile?.user?.username ? undefined : 'save-editable-username');
  const profileHref = profile?.details?.isPublic && profile?.user?.username
    ? publicProfileHref(profile.user.username) : null;
  return (
    <ProfileContent key={page+':'+selectionKey} page={page} profile={profile} profileHref={profileHref} busy={busy} serverErrors={serverErrors} clearFieldError={clearFieldError} saveProfile={saveProfile}/>
  );
}
