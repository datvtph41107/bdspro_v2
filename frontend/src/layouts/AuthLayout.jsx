import React from 'react';
import styles from './AuthLayout.module.css';
import { localMailbox } from '../config/runtime.js';

export default function AuthLayout({blocked, health, children}) {
  return <div className={styles.shell}>
        <header className={styles['auth-header']} inert={blocked}>
          <div className={styles['brand']}><span className={styles['brand-mark']} aria-hidden="true">B</span> BDSPro</div>
          {localMailbox && <span className={styles['version']}>LOCAL DEVELOPMENT</span>}
        </header>
        <section className={styles['panel']} inert={blocked}>{children}</section>
        <footer className={styles['auth-footer']} inert={blocked}>
          <span>BDSPro</span>
          <div className={styles['system']}><span className={[styles.dot,styles[health]].filter(Boolean).join(' ')}></span> Backend {health === 'ready' ? 'ready' : health === 'checking' ? 'checking' : 'unavailable'}</div>
          {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">Open Mailpit</a>}
        </footer>
  </div>;
}
