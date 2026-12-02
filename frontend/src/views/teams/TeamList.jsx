import React from 'react';
import { Button } from '../../components/ui/index.jsx';
import { TeamAvatar } from '../../components/team/TeamAvatar.jsx';
import styles from './Teams.module.css';
export default function TeamList({list,currentTeam,busy,loading,create,settings,switchTeam,leave,respond,refresh,personal,signInAgain}){
  const teams=(list?.workspaces||[]).filter(item=>item.kind==='team');
  const sorted=[...teams].sort((a,b)=>Number(b.id===currentTeam?.id)-Number(a.id===currentTeam?.id));
  return <div className={styles.list}>
    <header className={styles.heading}><div><h2>Teams</h2><p>List of all the teams you've joined.</p></div><Button disabled={busy} onClick={create}>Create Team</Button></header>
    {loading&&!list?<p role="status">Loading teams…</p>:!list?<Button variant="secondary" disabled={busy} onClick={refresh}>Refresh</Button>:sorted.length===0?<p className={styles.empty}>You haven't joined any teams yet.</p>:
      <div className={styles.cards}>{sorted.map(team=>{
        const current=currentTeam?.id===team.id;
        return <article key={team.id} className={styles.teamCard} data-current={current}>
          <TeamAvatar name={team.name} color={team.logoColor}/><div className={styles.cardIdentity}><strong>{team.name}</strong>{current&&<span className={styles.current}>CURRENT TEAM</span>}</div>
          <div className={styles.cardActions}>{current?<><Button variant="secondary" disabled={busy} onClick={()=>settings(team.id)}>Settings</Button><Button variant="destructive" disabled={busy} onClick={()=>leave(team.id)}>Leave</Button></>:<Button variant="secondary" disabled={busy} onClick={()=>switchTeam(team.id)}>Switch</Button>}</div>
        </article>
      })}</div>}
    {!!list?.invitations.length&&<section className={styles.extra}><h3>Invitations</h3>{list.invitations.map(i=><div className={styles.member} key={i.id}><div><strong>{i.name}</strong><small>{i.role} · Expires {new Date(i.expiresAt).toLocaleDateString()}</small></div><div className={styles.cardActions}><Button disabled={busy} onClick={()=>respond(i.id,'accept')}>Accept</Button><Button variant="secondary" disabled={busy} onClick={()=>respond(i.id,'decline')}>Decline</Button></div></div>)}</section>}
    <div className={styles.listFooter}><Button variant="link" disabled={busy} onClick={personal}>Personal workspace</Button><Button variant="link" disabled={busy} onClick={refresh}>Refresh</Button><Button variant="link" disabled={busy} onClick={signInAgain}>Sign in again for team access</Button></div>
  </div>;
}
