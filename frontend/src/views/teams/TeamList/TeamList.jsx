import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { formatCopy, useLocale, useDateFormatter } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { TeamAvatar } from '../../../components/team/TeamAvatar/index.js';
import styles from './TeamList.module.css';
import teamStyles from '../../../components/team/TeamLayout/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';

export default function TeamList() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({list,currentTeam,busy,loading,navigate,switchTeam,respond,refresh,signInAgain}) =>
    <TeamListPanel {...{list,currentTeam,busy,loading,switchTeam,respond,refresh,signInAgain}}
      create={()=>navigate(routePrivate.createTeam.id)} settings={id=>navigate(routePrivate.teamProfile.id, { teamId: id })}
      leave={id=>navigate(routePrivate.leaveTeam.id, { teamId: id })} personal={()=>navigate(routePrivate.personalWorkspace.id)}/>}</TeamPage>
    </>
  );
}

function TeamListPanel({list,currentTeam,busy,loading,create,settings,switchTeam,leave,respond,refresh,personal,signInAgain}){
  const {locale,resources}=useLocale(),common=resources.common,copy=resources.teams.TeamList;
  const formatDate=useDateFormatter(locale),roles=resources.roles;
  const teams=(list?.workspaces||[]).filter(item=>item.kind==='team');
  const sorted=[...teams].sort((a,b)=>Number(b.id===currentTeam?.id)-Number(a.id===currentTeam?.id));
  return <div className={styles.list}>
    <header className={teamStyles.heading}><div><h2 className={teamStyles.title}>{copy.teams}</h2><p className={teamStyles.subtitle}>{copy.list_of_all_the_teams}</p></div><Button disabled={busy} onClick={create}>{copy.create_team}</Button></header>
    {loading&&list&&<LoadingIndicator variant="inline" label={common.loading}/>}
    {loading&&!list?<LoadingIndicator variant="skeleton" shape="cards" label={copy.loading_teams}/>:!list?null:sorted.length===0?<p className={styles.empty}>{copy.you_haven_t_joined_any}</p>:
      <div className={styles.cards}>{sorted.map(team=>{
        const current=currentTeam?.id===team.id;
        return <article key={team.id} className={styles.teamCard} data-current={current}>
          <TeamAvatar name={team.name} color={team.logoColor}/><div className={styles.cardIdentity}><strong>{team.name}</strong>{current&&<span className={styles.current}>{copy.current_team}</span>}</div>
          <div className={teamStyles.cardActions}>{current?<><Button variant="secondary" disabled={busy||loading} onClick={()=>settings(team.id)}>{copy.settings}</Button><Button variant="destructive" disabled={busy||loading} onClick={()=>leave(team.id)}>{copy.leave}</Button></>:<Button variant="secondary" disabled={busy||loading} onClick={()=>switchTeam(team.id)}>{copy.switch}</Button>}</div>
        </article>
      })}</div>}
    {!!list?.invitations.length&&<section className={teamStyles.extra}><h3 className={teamStyles.sectionTitle}>{copy.invitations}</h3>{list.invitations.map(i=><div className={teamStyles.member} key={i.id}><div><strong>{i.name}</strong><small>{roles[i.role]||i.role} · {formatCopy(copy.invitationExpires,{date:formatDate(i.expiresAt,'date')})}</small></div><div className={teamStyles.cardActions}><Button disabled={busy||loading} onClick={()=>respond(i.id,'accept')}>{copy.accept}</Button><Button variant="secondary" disabled={busy||loading} onClick={()=>respond(i.id,'decline')}>{copy.decline}</Button></div></div>)}</section>}
    <div className={styles.listFooter}><Button variant="link" disabled={busy} onClick={personal}>{copy.personal_workspace}</Button><Button variant="link" disabled={busy||loading} onClick={refresh}>{common.refresh}</Button><Button variant="link" disabled={busy} onClick={signInAgain}>{copy.sign_in_again_for_team}</Button></div>
  </div>;
}
