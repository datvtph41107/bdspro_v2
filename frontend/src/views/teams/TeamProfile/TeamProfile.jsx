import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { pagePath } from '~/routes/location.js';
import TeamProfileContent from './TeamProfileContent.jsx';

export default function TeamProfile() {
  return <TeamPage>{({teamId,revision,detail,busy,perform,change,back}) =>
    <TeamProfileContent key={teamId+':'+revision} detail={detail} teamHref={location.origin+pagePath('team-profile',teamId)} busy={busy} save={body=>perform(()=>change(body))} back={back}/>}</TeamPage>;
}
