import React from 'react';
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
  down:<path d="m6 9 6 6 6-6"/>,
};
function Icon({name}){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>}
const sections=[
  ['profile','Profile','profile'],
  ['account','Account','account'],
  ['mfa-settings','Two-factor authentication','shield'],
  ['sessions','Active sessions','clock'],
  ['workspaces','Teams','teams'],
  ['sign-in-methods','Sign-in methods','link'],
  ['account-data','Account data','data'],
];
function activeSection(page){
  if(page==='profile')return 'profile';
  if(['mfa-settings','mfa-enrollment','mfa-regenerate','mfa-disable'].includes(page))return 'mfa-settings';
  if(page==='sessions'||page==='workspaces'||page==='account-data')return page;
  if(['sign-in-methods','google-link','unlink-google'].includes(page))return 'sign-in-methods';
  return 'account';
}
export default function WorkspaceLayout({page,user,busy,blocked,navigate,logout,switchAccount,addAccount,children}){
  const name=user.displayName||user.username||user.email;
  const avatar=(name.trim()[0]||'B').toUpperCase();
  const selected=activeSection(page);
  return <div className={styles['workspace-shell']} inert={blocked}>
    <header className={styles['workspace-header']}>
      <div className={styles['workspace-header-left']}>
        <Button variant="ghost" className={styles['workspace-home']} type="button" aria-label="Account home" title="Account home" disabled={busy} onClick={()=>navigate('account')}><Icon name="home"/></Button>
        <Button variant="ghost" className={styles['workspace-top-link']} type="button" disabled={busy} onClick={()=>navigate('workspaces')}>Workspaces <Icon name="down"/></Button>
      </div>
      <div className={styles['workspace-wordmark']}>BDSPro</div>
      <div className={styles['workspace-header-right']}>
        <Button variant="ghost" className={styles['workspace-home']} type="button" aria-label="Account settings" title="Account settings" disabled={busy} onClick={()=>navigate('account')}><Icon name="settings"/></Button>
        <details className={styles['workspace-user-menu']}>
          <summary><span className={styles['workspace-user-label']}>{user.username||name}</span><span className={styles['workspace-avatar']}>{avatar}</span><Icon name="down"/></summary>
          <div className={styles['workspace-menu-content']}>
            <div className={styles['workspace-menu-identity']}><strong>{name}</strong><span>{user.email}</span></div>
            {[
              ['Profile',()=>navigate('profile')],
              ['Account settings',()=>navigate('account')],
              ['Switch account',switchAccount],
              ['Add account',addAccount],
              ['Sign out',logout],
            ].map(([label,action])=><Button variant="ghost" key={label} type="button" disabled={busy} onClick={e=>{e.currentTarget.closest('details').open=false;action()}}>{label}</Button>)}
          </div>
        </details>
      </div>
    </header>
    <div className={styles['workspace-body']}>
      <aside className={styles['workspace-sidebar']}>
        <div className={styles['workspace-sidebar-identity']}><span className={styles['workspace-avatar']}>{avatar}</span><strong>{user.username||name}</strong></div>
        <nav aria-label="Account settings">
          {sections.map(([id,label,icon])=><Button variant="ghost" key={id} type="button" className={[styles['workspace-nav'], selected===id ? styles.active : ''].filter(Boolean).join(' ')} aria-current={selected===id?'page':undefined} disabled={busy} onClick={()=>navigate(id)}><Icon name={icon}/><span>{label}</span></Button>)}
        </nav>
      </aside>
      <section className={styles['workspace-content']} aria-label="Account settings content">{children}</section>
    </div>
  </div>;
}
