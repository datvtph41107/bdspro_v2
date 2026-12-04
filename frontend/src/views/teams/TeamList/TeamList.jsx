import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import TeamListContent from './TeamListContent.jsx';

export default function TeamList() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({list,currentTeam,busy,loading,navigate,switchTeam,respond,refresh,signInAgain}) =>
    <TeamListContent {...{list,currentTeam,busy,loading,switchTeam,respond,refresh,signInAgain}}
      create={()=>navigate(routePrivate.createTeam.id)} settings={id=>navigate(routePrivate.teamProfile.id, { teamId: id })}
      leave={id=>navigate(routePrivate.leaveTeam.id, { teamId: id })} personal={()=>navigate(routePrivate.personalWorkspace.id)}/>}</TeamPage>
    </>
  );
}
