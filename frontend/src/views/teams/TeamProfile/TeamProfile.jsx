import { TeamProfileRoute } from '~/routes/pages.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { pagePath } from '~/routes/location.js';
import TeamProfileContent from './TeamProfileContent.jsx';

export default function TeamProfile() {
  return <TeamPage>{({teamId,revision,detail,busy,change,back}) =>
    <TeamProfileContent key={teamId+':'+revision} detail={detail} teamHref={location.origin+pagePath(TeamProfileRoute.id,teamId)} busy={busy} save={change} back={back}/>}</TeamPage>;
}
