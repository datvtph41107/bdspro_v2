import { Anchor } from '../../components/ui/Anchor/index.js';
import { useResources } from '../../core/i18n/index.js';
import React from 'react';
import styles from './AuthLayout.module.css';
import LanguageSetting from '../../components/preferences/LanguageSetting/index.js';
import { useHealth } from '../../hooks/useHealth.js';
import { localMailbox } from '../../config/runtime.js';
import { pages } from '../../routes/pages.js';

export default function AuthLayout({ page, blocked, children }) {
  const health=useHealth(localMailbox);
  const resources=useResources(),copy=resources.layout.AuthLayout;
  const registration = page === 'register';
  const compactBrand=pages[page]?.compactFrame === true;
  const brand = <div className={styles.brand}><span className={styles.brandMark} aria-hidden="true">{copy.b}</span>{copy.bdspro}</div>;

  return <div className={styles.shell} data-auth-page={page} data-auth-frame={compactBrand?'compact':'standard'}>
    {!registration && <header className={styles.header} inert={blocked}>{compactBrand?<div className={styles.markOnly} aria-label={copy.bdspro}><span className={styles.brandMark} aria-hidden="true">{copy.b}</span></div>:brand}</header>}
    <section className={registration ? styles.registration : styles.panel} inert={blocked}>
      {registration && <aside className={styles.intro}>
        {brand}
        <h2>{copy.signupTitle}</h2>
        <ul><li>{copy.signupIdentity}</li><li>{copy.signupWorkspace}</li><li>{copy.signupTeams}</li></ul>
        <svg className={styles.illustration} viewBox="0 0 320 180" fill="none" aria-hidden="true">
          <rect x="45" y="24" width="230" height="130" rx="12" fill="var(--surface)" stroke="var(--border)"/>
          <path d="M45 49h230M91 49v105" stroke="var(--border)"/>
          <circle cx="60" cy="37" r="3" fill="var(--accent-brand)"/><circle cx="72" cy="37" r="3" fill="var(--border)"/>
          <rect x="58" y="65" width="21" height="5" rx="2" fill="var(--border)"/>
          <rect x="58" y="80" width="21" height="5" rx="2" fill="var(--border)"/>
          <rect x="108" y="64" width="67" height="31" rx="4" fill="var(--accent-soft)" stroke="var(--border)"/>
          <rect x="189" y="64" width="67" height="31" rx="4" fill="var(--surface-subtle)" stroke="var(--border)"/>
          <path d="M111 137l35-24 26 14 29-20 44 30" stroke="var(--accent-brand)" strokeWidth="2" strokeLinecap="round"/>
          <rect x="20" y="112" width="60" height="56" rx="8" fill="var(--surface)" stroke="var(--border)"/>
          <path d="M34 137l16-13 16 13v18H34z" fill="var(--accent-soft)" stroke="var(--accent-brand)" strokeLinejoin="round"/>
          <rect x="46" y="143" width="8" height="12" rx="1" fill="var(--accent-brand)"/>
        </svg>
      </aside>}
      {children}
    </section>
    <footer className={styles.footer} inert={blocked}>
      <LanguageSetting compact busy={blocked}/>
      <span>{copy.bdspro_2}</span>
      {localMailbox && <><span className={styles.version}>{copy.local_development}</span>
        <div className={styles.system}><span className={[styles.dot,styles[health]].filter(Boolean).join(' ')}></span>{copy.backend}{health === 'ready' ? copy.ready : health === 'checking' ? copy.checking : copy.unavailable}</div>
        <Anchor href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit}</Anchor>{compactBrand&&<small className={styles.footerNote}>{resources.layout.PageFrame.chi_dung_moi_truong_local}</small>}</>}
    </footer>
  </div>;
}
