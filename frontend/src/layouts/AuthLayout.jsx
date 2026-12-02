import React from 'react';
import { localMailbox } from '../config/runtime.js';

export default function AuthLayout({blocked, health, children}) {
  return <>
        <header className="auth-header" inert={blocked}>
          <div className="brand"><span className="brand-mark" aria-hidden="true">B</span> BDSPro</div>
          {localMailbox && <span className="version">LOCAL DEVELOPMENT</span>}
        </header>
        <section className="panel" inert={blocked}>{children}</section>
        <footer className="auth-footer" inert={blocked}>
          <span>BDSPro</span>
          <div className="system"><span className={'dot ' + health}></span> Backend {health === 'ready' ? 'ready' : health === 'checking' ? 'checking' : 'unavailable'}</div>
          {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">Open Mailpit</a>}
        </footer>
  </>;
}
