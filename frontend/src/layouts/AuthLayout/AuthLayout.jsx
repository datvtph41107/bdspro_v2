import { useResources } from '../../core/i18n/index.js';
import React from 'react';
import styles from './AuthLayout.module.css';
import LanguageSetting from '../../components/preferences/LanguageSetting/index.js';
import { localMailbox } from '../../config/runtime.js';

export default function AuthLayout({blocked, health, children}) {
  const copy=useResources().layout.AuthLayout;
  return <div className={styles.shell}>
        <header className={styles['auth-header']} inert={blocked}>
          <div className={styles['brand']}><span className={styles['brand-mark']} aria-hidden="true">{copy.b}</span>{copy.bdspro}</div>
        </header>
        <section className={styles['panel']} inert={blocked}>{children}</section>
        <footer className={styles['auth-footer']} inert={blocked}>
          <LanguageSetting compact busy={blocked}/>
          <span>{copy.bdspro_2}</span>
          {localMailbox && <span className={styles['version']}>{copy.local_development}</span>}
          <div className={styles['system']}><span className={[styles.dot,styles[health]].filter(Boolean).join(' ')}></span>{copy.backend}{health === 'ready' ? copy.ready : health === 'checking' ? copy.checking : copy.unavailable}</div>
          {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit}</a>}
        </footer>
  </div>;
}
