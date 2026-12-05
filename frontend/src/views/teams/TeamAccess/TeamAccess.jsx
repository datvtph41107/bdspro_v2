import { useLocale, useDateFormatter } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { SettingGroup, SettingRow } from '../../../components/ui/Settings/index.js';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import React,{useState} from 'react';
import TeamPage from '~/views/teams/TeamPage';

export default function TeamAccess() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,detail,busy,signInAgain,navigate,revoke}) =>
    <TeamAccessPanel detail={detail} busy={busy} signInAgain={signInAgain} leave={()=>navigate(routePrivate.leaveTeam.id, { teamId })} revoke={revoke}/>}</TeamPage>
    </>
  );
}

function TeamAccessPanel({detail,busy,revoke,signInAgain,leave}){
  const {locale,resources}=useLocale(),copy=resources.teams.TeamAccess;
  const formatDate=useDateFormatter(locale),roles=resources.roles,common=resources.common;
  const [confirming,setConfirming]=useState(false);
  return <section><h2>{copy.team_access}</h2><p>{copy.manage_your_access_and_sessions}</p><SettingGroup>
    <SettingRow title={copy.your_role} description={roles[detail.role]||detail.role}/>
    <SettingRow title={copy.team_access_expires} description={formatDate(detail.teamAccessExpiresAt)||common.unavailable} action={<Button variant="secondary" disabled={busy} onClick={signInAgain}>{copy.sign_in_again}</Button>}/>
    <SettingRow title={copy.revoke_team_sessions} description={copy.end_your_access_to_this} action={<Button variant="secondary" disabled={busy} onClick={()=>setConfirming(true)}>{copy.revoke}</Button>}/>
    <SettingRow title={copy.leave_team} description={copy.review_membership_and_ownership_before} action={<Button variant="destructive" disabled={busy} onClick={leave}>{copy.leave}</Button>}/>
  </SettingGroup>{confirming&&<ConfirmDialog title={copy.revoke_your_access_to_this} action={copy.revoke} busy={busy} cancel={()=>setConfirming(false)} confirm={()=>{setConfirming(false);revoke()}}/>}</section>;
}
