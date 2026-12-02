import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App.jsx';
import PublicProfile from './views/account/PublicProfile/index.js';
import { bootstrap } from './app/bootstrap.js';
import { initializePreferences } from './core/preferences/index.js';
import { initializeLanguage, getSnapshot } from './core/i18n/index.js';

const root = createRoot(document.getElementById('root'));

async function start() {
  // Proof consumption is synchronous and precedes any asynchronous resource load.
  const publicRoute = location.pathname.match(/^\/u\/([a-z0-9][a-z0-9_]{2,31})\/?$/i);
  const runtime = publicRoute ? null : bootstrap();
  initializePreferences();
  await initializeLanguage();
  root.render(publicRoute ? <PublicProfile username={publicRoute[1]}/> : <App runtime={runtime}/>);
}

void start().catch(() => {
  // Fail closed. Never display exception text, callback data or storage contents.
  root.render(<main role="alert" className="error">{getSnapshot().resources.errors.startup_failed}</main>);
});
