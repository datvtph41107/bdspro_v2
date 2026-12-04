import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { staleOperation } from '~/hooks/useAction.js';
import { useRouteAction } from '~/hooks/useRouteAction.js';
import { useSession, useFeedback } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import ProfileContent from './ProfileContent.jsx';
import { publicProfileHref } from '~/routes/public-entry.js';

export default function Profile() {
  const heading = usePageCopy();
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
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ProfileContent key={page+':'+selectionKey} page={page} profile={profile} profileHref={profileHref} busy={busy} serverErrors={serverErrors} clearFieldError={clearFieldError} saveProfile={saveProfile}/>
    </>
  );
}
