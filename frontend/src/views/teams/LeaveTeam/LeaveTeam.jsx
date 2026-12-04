import { TeamMembersRoute } from '~/routes/pages.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import LeaveTeamContent from './LeaveTeamContent.jsx';

export default function LeaveTeam() {
  return <TeamPage>{({teamId,revision,team,detail,sessionId,busy,leave,back,onInvalidSession,navigate}) =>
    <LeaveTeamContent key={teamId+':'+revision} {...{team,detail,sessionId,busy,leave,back,onInvalidSession}}
      manageMembers={()=>navigate(TeamMembersRoute.id, { teamId })}/>}</TeamPage>;
}
