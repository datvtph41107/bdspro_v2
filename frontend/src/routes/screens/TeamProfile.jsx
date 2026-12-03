import React from 'react';
import TeamPage from '../TeamPage.jsx';
import TeamProfile from '../../views/teams/TeamProfile/index.js';

export default function TeamProfileRoute() {
  return <TeamPage>{({teamId,revision,detail,busy,perform,change,back}) =>
    <TeamProfile key={teamId+':'+revision} detail={detail} busy={busy} save={body=>perform(()=>change(body))} back={back}/>}</TeamPage>;
}
