import React from 'react';
import TeamPage from '../TeamPage.jsx';
import TeamMembers from '../../views/teams/TeamMembers/index.js';

export default function TeamMembersRoute() {
  return <TeamPage>{({teamId,detail,sessionId,busy,perform,change,onInvalidSession}) =>
    <TeamMembers key={teamId} {...{detail,sessionId,busy,perform,change,onInvalidSession}}/>}</TeamPage>;
}
