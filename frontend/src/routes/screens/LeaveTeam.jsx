import React from 'react';
import TeamPage from '../TeamPage.jsx';
import LeaveTeam from '../../views/teams/LeaveTeam/index.js';

export default function LeaveTeamRoute() {
  return <TeamPage>{({teamId,revision,team,detail,sessionId,busy,perform,leave,back,onInvalidSession,navigate}) =>
    <LeaveTeam key={teamId+':'+revision} {...{team,detail,sessionId,busy,perform,leave,back,onInvalidSession}}
      manageMembers={()=>navigate('team-members',teamId)}/>}</TeamPage>;
}
