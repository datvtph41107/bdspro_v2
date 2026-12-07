import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { shallowEqual } from 'react-redux';
import { pagePath } from '~/routes/location.ts';
import { routePrivate } from '~/config/routes.config.ts';
import { useResources } from '~/core/i18n/index.js';
import { TeamAvatar } from '~/components/team/TeamAvatar/index.js';
import { Button } from '~/components/ui/Button/index.js';
import { Input } from '~/components/ui/Input/index.js';
import { Dialog } from '~/components/ui/Dialog/index.js';
import styles from './WorkspaceLayout.module.css';
import PageFrame from '~/layouts/PageFrame/index.js';
import { useAppSelector } from '~/redux/hooks.ts';
import { selectSelectedSession, selectExpired, selectRestoreRevision, selectUser } from '~/redux/slices/session.slice.ts';
import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { sessionKey } from '~/core/session/sessionStorage.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { useSessionActions } from '~/app/context.js';
import { selectCurrentTeam, selectRouteTeam } from '~/redux/slices/workspace.slice.ts';

const paths={
  home:<><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/></>,
  profile:<><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c0-3 6-3 6 0m3-6h4m-4 4h4"/></>,
  account:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M6 19c0-5 12-5 12 0"/></>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
  teams:<><rect x="6" y="6" width="12" height="12" rx="2" transform="rotate(45 12 12)"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m12 2 2 3 4-1 2 4-2 3 2 3-2 4-4-1-2 3-2-3-4 1-2-4 2-3-2-3 2-4 4 1z"/></>,
  shield:<><path d="M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  key:<><circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-5-5 3-3m0 6 3-3"/></>,
  down:<path d="m6 9 6 6 6-6"/>,
};
function Icon({name}){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>}
// Only resumable sidebar destinations are links. Session changes and
// transient security commands continue to use explicit actions.
function WorkspaceNavLink({ id, teamId = null, active = false, disabled = false, children }) {
  return <Link to={pagePath(id, teamId)} className={styles['workspace-nav']}
    aria-current={active ? 'page' : undefined} aria-disabled={disabled || undefined}
    tabIndex={disabled ? -1 : undefined}
    onClick={event => { if (disabled) event.preventDefault(); }}
    onAuxClick={event => { if (disabled) event.preventDefault(); }}>
    {children}
  </Link>;
}

// Search and account-menu updates belong to the header, not the route subtree.
function WorkspaceHeader({page,teamId,workspaceId,user,busy,currentTeam,navigate,logout,switchAccount,sections,copy,name,avatar}) {
  const [search,setSearch]=useState('');
  const [switchConfirm,setSwitchConfirm]=useState(false);
  const confirmTitle=useId();
  const common=useResources($=>$.common);
  const searchBox=useRef(null),searchInput=useRef(null),accountMenu=useRef(null);
  useEffect(()=>{setSearch('');if(accountMenu.current)accountMenu.current.open=false},[page,teamId,workspaceId,user.id]);
  useEffect(()=>{
    function outside(event){
      if(!searchBox.current?.contains(event.target))setSearch('');
      if(accountMenu.current?.open&&!accountMenu.current.contains(event.target))accountMenu.current.open=false;
    }
    document.addEventListener('pointerdown',outside);
    return()=>document.removeEventListener('pointerdown',outside);
  },[]);
  const matches=sections.filter(([id,label])=>id!=='api-keys'&&label.toLowerCase().includes(search.trim().toLowerCase()));
  return <header className={styles['workspace-header']}>
      <div className={styles['workspace-header-left']}>
        <Button variant="ghost" className={styles['workspace-home']} type="button" aria-label={copy.account_home} title={copy.account_home} disabled={busy} onClick={()=>navigate(routePrivate.account.id)}><Icon name="home"/></Button>
        <Button variant="ghost" className={styles['workspace-top-link']} type="button" disabled={busy} onClick={()=>navigate(routePrivate.workspaces.id)}>{copy.workspaces}<Icon name="down"/></Button>
      </div>
      <div ref={searchBox} className={styles['workspace-search']} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();setSearch('');searchInput.current?.focus()}}}>
        <Input ref={searchInput} type="search" aria-label={copy.search_settings} aria-controls={search.trim()?'workspace-search-results':undefined} disabled={busy} placeholder={copy.search} value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!busy&&matches[0]&&search.trim()){navigate(matches[0][0]);setSearch('')}}}/>
        {search.trim()&&<div id="workspace-search-results" className={styles['workspace-search-results']}>{matches.length?matches.map(([id,label])=><Button key={id} variant="ghost" disabled={busy} onClick={()=>{navigate(id);setSearch('')}}>{label}</Button>):<small role="status">{copy.no_matching_settings}</small>}</div>}
      </div>
      <div className={styles['workspace-header-right']}>
        <Button variant="ghost" size="icon" aria-label={copy.notification_preferences} title={copy.notification_preferences} disabled={busy} onClick={()=>navigate(routePrivate.notifications.id)}><Icon name="bell"/></Button>
        <Button variant="ghost" className={styles['workspace-home']} type="button" aria-label={copy.account_settings} title={copy.account_settings} disabled={busy} onClick={()=>navigate(routePrivate.account.id)}><Icon name="settings"/></Button>
        <details ref={accountMenu} className={styles['workspace-user-menu']} onKeyDown={event=>{if(event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus()}}}>
          <summary aria-label={copy.accountMenu} aria-disabled={busy} onClick={event=>{if(busy)event.preventDefault()}}>{currentTeam&&<TeamAvatar name={currentTeam.name} color={currentTeam.logoColor} size="xs"/>}<span className={styles['workspace-user-label']}>{currentTeam?.name||user.username||name}</span><span className={styles['workspace-avatar']}>{avatar}</span><Icon name="down"/></summary>
          <div className={styles['workspace-menu-content']}>
            <div className={styles['workspace-menu-identity']}><strong>{name}</strong><span>{user.email}</span></div>
            {[
              [routePrivate.profile.id,copy.profile,()=>navigate(routePrivate.profile.id)],
              ['account',copy.account_settings,()=>navigate(routePrivate.account.id)],
              ...(currentTeam?[['team-settings',copy.team_settings,()=>navigate(routePrivate.teamProfile.id, { teamId: currentTeam.id })]]:[]),
              ['teams',copy.teams,()=>navigate(routePrivate.workspaces.id)],
              ['switch',copy.switch_account,()=>setSwitchConfirm(true)],
              ['logout',copy.sign_out,()=>logout()],
            ].map(([id,label,action])=><Button variant="ghost" key={id} type="button" disabled={busy} onClick={e=>{e.currentTarget.closest('details').open=false;action()}}>{label}</Button>)}
          </div>
        </details>
      </div>
      {switchConfirm&&<Dialog aria-labelledby={confirmTitle} onCancel={()=>{if(!busy)setSwitchConfirm(false)}}>
        <h3 id={confirmTitle}>{copy.switch_account}</h3>
        <p>{copy.switch_account_browser_notice}</p>
        <div className="stack">
          <Button variant="secondary" disabled={busy} data-dialog-initial-focus="" onClick={()=>setSwitchConfirm(false)}>{common.cancel}</Button>
          <Button disabled={busy} onClick={()=>{setSwitchConfirm(false);switchAccount()}}>{copy.switch_account}</Button>
        </div>
      </Dialog>}
    </header>;
}

function SelectedWorkspace() {
  const { page, teamId, workspaceId, navigate } = useNavigation();
  const user = useAppSelector(selectUser, shallowEqual);
  const { logout, switchAccount } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const expired = useAppSelector(selectExpired);
  const rememberedTeam = useAppSelector(selectCurrentTeam);
  const personal = page === routePrivate.personalWorkspace.id || page === routePrivate.personalWorkspaceDetail.id;
  // The remembered team is a hint, not the active personal ownership context.
  const currentTeam = personal ? null : rememberedTeam;
  const visibleRouteTeam = useAppSelector(selectRouteTeam);
  const content = <PageFrame page={page} signedInWorkspace>
    <Outlet />
  </PageFrame>;
  const copy=useResources($ => $.layout.WorkspaceLayout);
  const sections=[
  [routePrivate.profile.id,copy.profile,'profile'],
  [routePrivate.account.id,copy.account,'account'],
  [routePrivate.notifications.id,copy.notifications,'bell'],
  [routePrivate.activeSessions.id,copy.active_sessions,'clock'],
  [routePrivate.workspaces.id,copy.teams,'teams'],
  ['api-keys',copy.api_keys,'key'],
];
  const name=user.displayName||user.username||user.email;
  const avatar=(name.trim()[0]||'B').toUpperCase();
  const teamSections=[[routePrivate.teamMembers.id,copy.members,'teams'],[routePrivate.teamProfile.id,copy.team_profile,'profile'],[routePrivate.teamAccess.id,copy.team_access,'shield']];
  const teamSettings = teamSections.some(([id]) => id === page);
  const fullTeamPage = page === routePrivate.createTeam.id || page === routePrivate.leaveTeam.id;
  const teamPage = teamSettings || fullTeamPage || page === routePrivate.workspaces.id || page === routePrivate.personalWorkspace.id || page === routePrivate.personalWorkspaceDetail.id;
  const selected = teamPage ? routePrivate.workspaces.id
    : sections.some(([id]) => id === page) ? page : routePrivate.account.id;
  const chrome = teamSettings ? 'team' : fullTeamPage ? 'full' : 'account';
  return <div className={styles['workspace-shell']} inert={Boolean(expired)}>
    <WorkspaceHeader {...{page,teamId,workspaceId,user,busy,currentTeam,navigate,logout,sections,copy,name,avatar}} switchAccount={switchAccount}/>
    <div className={styles['workspace-body']} data-chrome={chrome}>
      {teamSettings?<aside className={styles['workspace-sidebar']}>
        <div className={styles['workspace-sidebar-identity']}><TeamAvatar name={visibleRouteTeam?.name||'Team'} color={visibleRouteTeam?.logoColor} size="xs"/><strong>{visibleRouteTeam?.name||copy.team_settings}</strong></div>
        <nav aria-label={copy.team_management}>
          <div className={styles['team-nav-heading']}>{copy.team_management_2}</div>
          {teamSections.map(([id,label,icon])=><WorkspaceNavLink key={id} id={id} teamId={teamId} active={page===id} disabled={busy}><Icon name={icon}/><span>{label}</span></WorkspaceNavLink>)}
          <WorkspaceNavLink id={routePrivate.workspaces.id} disabled={busy}><Icon name="home"/><span>{copy.back_to_teams}</span></WorkspaceNavLink>
        </nav>
      </aside>:!fullTeamPage&&(<aside className={styles['workspace-sidebar']}>
        <div className={styles['workspace-sidebar-identity']}><span className={styles['workspace-avatar']}>{avatar}</span><strong>{user.username||name}</strong></div>
        <nav aria-label={copy.account_settings}>
          {sections.map(([id,label,icon])=>id==='api-keys'
            ? <Button variant="ghost" key={id} type="button" className={styles['workspace-nav']} disabled title={copy.api_keys_are_not_available}><Icon name={icon}/><span>{label}</span></Button>
            : <WorkspaceNavLink key={id} id={id} active={selected===id} disabled={busy}><Icon name={icon}/><span>{label}</span></WorkspaceNavLink>)}
        </nav>
      </aside>)}
      <section className={styles['workspace-content']} aria-label={copy.account_settings_content}>{content}</section>
    </div>
  </div>;
}

export default function WorkspaceLayout() {
  const selectionKey = useAppSelector(state => sessionKey(selectSelectedSession(state)));
  const restoreRevision = useAppSelector(selectRestoreRevision);
  return <SelectedWorkspace key={JSON.stringify([selectionKey, restoreRevision])}/>;
}
