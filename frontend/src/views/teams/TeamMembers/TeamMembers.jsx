import { PageFeedback } from '~/layouts/PageFrame';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import TeamMembersContent from './TeamMembersContent.jsx';

export default function TeamMembers() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,detail,sessionId,busy,change,onInvalidSession}) =>
    <TeamMembersContent key={teamId} {...{detail,sessionId,busy,change,onInvalidSession}}/>}</TeamPage>
    </>
  );
}
