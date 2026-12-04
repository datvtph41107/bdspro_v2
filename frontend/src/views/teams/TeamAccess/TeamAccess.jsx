import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import TeamAccessContent from './TeamAccessContent.jsx';

export default function TeamAccess() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,detail,busy,signInAgain,navigate,revoke}) =>
    <TeamAccessContent detail={detail} busy={busy} signInAgain={signInAgain} leave={()=>navigate(routePrivate.leaveTeam.id, { teamId })} revoke={revoke}/>}</TeamPage>
    </>
  );
}
