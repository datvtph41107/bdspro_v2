import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { pagePath } from '~/routes/location.js';
import TeamProfileContent from './TeamProfileContent.jsx';

export default function TeamProfile() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,revision,detail,busy,change,back}) =>
    <TeamProfileContent key={teamId+':'+revision} detail={detail} teamHref={location.origin+pagePath(routePrivate.teamProfile.id,teamId)} busy={busy} save={change} back={back}/>}</TeamPage>
    </>
  );
}
