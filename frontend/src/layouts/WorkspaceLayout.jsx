import React, { useState } from 'react';
import { pages } from '../routes/pages.js';
import { TeamAvatar } from '../components/team/TeamAvatar.jsx';
import {Button} from '../components/ui/index.jsx';
import styles from './WorkspaceLayout.module.css';

// Layout only. Authentication, selected-session state and API operations
// belong to App and the existing feature components.
const paths={
  home:<><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/></>,
  profile:<><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c0-3 6-3 6 0m3-6h4m-4 4h4"/></>,
  account:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M6 19c0-5 12-5 12 0"/></>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
  teams:<><rect x="6" y="6" width="12" height="12" rx="2" transform="rotate(45 12 12)"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></>,
  link:<><path d="m10 13 4-4m-6 7-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 10a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1" transform="translate(2 0) scale(.85)"/></>,
  data:<><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6m-6 4h6"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m12 2 2 3 4-1 2 4-2 3 2 3-2 4-4-1-2 3-2-3-4 1-2-4 2-3-2-3 2-4 4 1z"/></>,
  shield:<><path d="M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  key:<><circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-5-5 3-3m0 6 3-3"/></>,
  apps:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  down:<path d="m6 9 6 6 6-6"/>,
};
function Icon({name}){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>}
const sections=[
  ['profile','Profile','profile'],
  ['account','Account','account'],
  ['notifications','Notifications','bell'],
  ['sessions','Active sessions','clock'],
  ['workspaces','Teams','teams'],
  ['authorized-apps','Authorized apps','apps'],
  ['api-keys','API keys','key'],
];
function activeSection(page){
  if(['profile','notifications','sessions','workspaces','authorized-apps'].includes(page))return page;
  if(['google-link','unlink-google'].includes(page))return 'authorized-apps';
  return 'account';
}
export default function WorkspaceLayout({page,teamId,routeTeam,currentTeam,user,busy,blocked,navigate,logout,switchAccount,addAccount,children}){
  const name=user.displayName||user.username||user.email;
  const avatar=(name.trim()[0]||'B').toUpperCase();
  const selected=pages[page]?.feature==='teams'||page==='personal-workspace'?'workspaces':activeSection(page);
  const chrome=pages[page]?.chrome;
  const teamSections=[['team-members','Members','teams'],['team-profile','Team profile','profile'],['team-access','Team access','shield']];
  const [search,setSearch]=useState('');
  const matches=sections.filter(([id,label])=>id!=='api-keys'&&label.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className={styles['workspace-shell']} inert={blocked}>
    <header className={styles['workspace-header']}>
      <div className={styles['workspace-header-left']}>
        <Button variant="ghost" className={styles['workspace-home']} type="button" aria-label="Account home" title="Account home" disabled={busy} onClick={()=>navigate('account')}><Icon name="home"/></Button>
        <Button variant="ghost" className={styles['workspace-top-link']} type="button" disabled={busy} onClick={()=>navigate('workspaces')}>Workspaces <Icon name="down"/></Button>
      </div>
      <div className={styles['workspace-search']}>
        <input aria-label="Search settings" disabled={busy} placeholder="⌕  Search" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setSearch('');if(e.key==='Enter'&&matches[0]&&search.trim()){navigate(matches[0][0]);setSearch('')}}}/>
        {search.trim()&&<div className={styles['workspace-search-results']}>{matches.length?matches.map(([id,label])=><Button key={id} variant="ghost" disabled={busy} onClick={()=>{navigate(id);setSearch('')}}>{label}</Button>):<small>No matching settings</small>}</div>}
      </div>
      <div className={styles['workspace-header-right']}>
        <Button variant="ghost" size="icon" aria-label="Notification preferences" title="Notification preferences" disabled={busy} onClick={()=>navigate('notifications')}><Icon name="bell"/></Button>
        <Button variant="ghost" className={styles['workspace-home']} type="button" aria-label="Account settings" title="Account settings" disabled={busy} onClick={()=>navigate('account')}><Icon name="settings"/></Button>
        <details className={styles['workspace-user-menu']}>
          <summary>{currentTeam&&<TeamAvatar name={currentTeam.name} color={currentTeam.logoColor}/>}<span className={styles['workspace-user-label']}>{currentTeam?.name||user.username||name}</span><span className={styles['workspace-avatar']}>{avatar}</span><Icon name="down"/></summary>
          <div className={styles['workspace-menu-content']}>
            <div className={styles['workspace-menu-identity']}><strong>{name}</strong><span>{user.email}</span></div>
            {[
              ['Profile',()=>navigate('profile')],
              ['Account settings',()=>navigate('account')],
              ...(currentTeam?[['Team settings',()=>navigate('team-profile',currentTeam.id)]]:[]),
              ['Teams',()=>navigate('workspaces')],
              ['Switch account',switchAccount],
              ['Add account',addAccount],
              ['Sign out',logout],
            ].map(([label,action])=><Button variant="ghost" key={label} type="button" disabled={busy} onClick={e=>{e.currentTarget.closest('details').open=false;action()}}>{label}</Button>)}
          </div>
        </details>
      </div>
    </header>
    <div className={styles['workspace-body']} data-chrome={chrome||'account'}>
      {chrome==='team'?<aside className={styles['workspace-sidebar']}>
        <div className={styles['workspace-sidebar-identity']}><TeamAvatar name={routeTeam?.name||'Team'} color={routeTeam?.logoColor}/><strong>{routeTeam?.name||'Team settings'}</strong></div>
        <nav aria-label="Team management">
          <div className={styles['team-nav-heading']}>Team Management</div>
          {teamSections.map(([id,label,icon])=><Button variant="ghost" key={id} className={[styles['workspace-nav'],page===id?styles.active:''].filter(Boolean).join(' ')} aria-current={page===id?'page':undefined} disabled={busy} onClick={()=>navigate(id,teamId)}><Icon name={icon}/><span>{label}</span></Button>)}
          <Button variant="ghost" className={styles['workspace-nav']} disabled={busy} onClick={()=>navigate('workspaces')}><Icon name="home"/><span>Back to teams</span></Button>
        </nav>
      </aside>:chrome!=='full'&&(<aside className={styles['workspace-sidebar']}>
        <div className={styles['workspace-sidebar-identity']}><span className={styles['workspace-avatar']}>{avatar}</span><strong>{user.username||name}</strong></div>
        <nav aria-label="Account settings">
          {sections.map(([id,label,icon])=><Button variant="ghost" key={id} type="button" className={[styles['workspace-nav'], selected===id ? styles.active : ''].filter(Boolean).join(' ')} aria-current={selected===id?'page':undefined} disabled={busy||id==='api-keys'} title={id==='api-keys'?'API keys are not available yet':undefined} onClick={()=>navigate(id)}><Icon name={icon}/><span>{label}</span></Button>)}
        </nav>
      </aside>)}
      <section className={styles['workspace-content']} aria-label="Account settings content">{children}</section>
    </div>
  </div>;
}
