import React from 'react';
import TeamPage from '~/routes/TeamPage.jsx';
import TeamMembersContent from './TeamMembersContent.jsx';

export default function TeamMembers() {
  return <TeamPage>{({teamId,detail,sessionId,busy,perform,change,onInvalidSession}) =>
    <TeamMembersContent key={teamId} {...{detail,sessionId,busy,perform,change,onInvalidSession}}/>}</TeamPage>;
}
