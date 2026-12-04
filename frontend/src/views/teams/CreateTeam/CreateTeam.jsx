import { PageFeedback } from '~/layouts/PageFrame';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { routePath } from '~/routes/pages.js';
import { routePrivate } from '~/config/routes.config.js';
import CreateTeamContent from './CreateTeamContent.jsx';

export default function CreateTeam() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({busy,create,back}) => <CreateTeamContent teamHrefTemplate={location.origin+routePath(routePrivate.teamProfile.id).replace(':teamId','{team-id}')} busy={busy} create={create} back={back}/>}</TeamPage>
    </>
  );
}
