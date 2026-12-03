import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import LeaveTeamContent from './LeaveTeamContent.jsx';

export default function LeaveTeam() {
  return <TeamPage>{({teamId,revision,team,detail,sessionId,busy,perform,leave,back,onInvalidSession,navigate}) =>
    <LeaveTeamContent key={teamId+':'+revision} {...{team,detail,sessionId,busy,perform,leave,back,onInvalidSession}}
      manageMembers={()=>navigate('team-members',teamId)}/>}</TeamPage>;
}
