import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import LeaveTeamContent from './LeaveTeamContent.jsx';

export default function LeaveTeam() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,revision,team,detail,sessionId,busy,leave,back,onInvalidSession,navigate}) =>
    <LeaveTeamContent key={teamId+':'+revision} {...{team,detail,sessionId,busy,leave,back,onInvalidSession}}
      manageMembers={()=>navigate(routePrivate.teamMembers.id, { teamId })}/>}</TeamPage>
    </>
  );
}
