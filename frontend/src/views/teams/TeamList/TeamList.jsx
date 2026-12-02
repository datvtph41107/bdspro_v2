import { useLocale,useDateFormatter } from '../../../core/i18n/index.js';
import { formatCopy } from '../../../core/i18n/format.js';
import React from 'react';
import { Button } from '../../../components/ui/index.jsx';
import { TeamAvatar } from '../../../components/team/TeamAvatar/index.js';
import styles from './TeamList.module.css';
export default function TeamList({list,currentTeam,busy,loading,create,settings,switchTeam,leave,respond,refresh,personal,signInAgain}){
  const {locale,resources}=useLocale(),common=resources.common,copy=resources.teams.TeamList;
  const formatDate=useDateFormatter(locale),roles=resources.roles;
  const teams=(list?.workspaces||[]).filter(item=>item.kind==='team');
  const sorted=[...teams].sort((a,b)=>Number(b.id===currentTeam?.id)-Number(a.id===currentTeam?.id));
  return <div className={styles.list}>
    <header className={styles.heading}><div><h2>{copy.teams}</h2><p>{copy.list_of_all_the_teams}</p></div><Button disabled={busy} onClick={create}>{copy.create_team}</Button></header>
    {loading&&!list?<p role="status">{copy.loading_teams}</p>:!list?<Button variant="secondary" disabled={busy||loading} onClick={refresh}>{common.refresh}</Button>:sorted.length===0?<p className={styles.empty}>{copy.you_haven_t_joined_any}</p>:
      <div className={styles.cards}>{sorted.map(team=>{
        const current=currentTeam?.id===team.id;
        return <article key={team.id} className={styles.teamCard} data-current={current}>
          <TeamAvatar name={team.name} color={team.logoColor}/><div className={styles.cardIdentity}><strong>{team.name}</strong>{current&&<span className={styles.current}>{copy.current_team}</span>}</div>
          <div className={styles.cardActions}>{current?<><Button variant="secondary" disabled={busy||loading} onClick={()=>settings(team.id)}>{copy.settings}</Button><Button variant="destructive" disabled={busy||loading} onClick={()=>leave(team.id)}>{copy.leave}</Button></>:<Button variant="secondary" disabled={busy||loading} onClick={()=>switchTeam(team.id)}>{copy.switch}</Button>}</div>
        </article>
      })}</div>}
    {!!list?.invitations.length&&<section className={styles.extra}><h3>{copy.invitations}</h3>{list.invitations.map(i=><div className={styles.member} key={i.id}><div><strong>{i.name}</strong><small>{roles[i.role]||i.role} · {formatCopy(copy.invitationExpires,{date:formatDate(i.expiresAt,'date')})}</small></div><div className={styles.cardActions}><Button disabled={busy||loading} onClick={()=>respond(i.id,'accept')}>{copy.accept}</Button><Button variant="secondary" disabled={busy||loading} onClick={()=>respond(i.id,'decline')}>{copy.decline}</Button></div></div>)}</section>}
    <div className={styles.listFooter}><Button variant="link" disabled={busy} onClick={personal}>{copy.personal_workspace}</Button><Button variant="link" disabled={busy} onClick={refresh}>{common.refresh}</Button><Button variant="link" disabled={busy} onClick={signInAgain}>{copy.sign_in_again_for_team}</Button></div>
  </div>;
}
