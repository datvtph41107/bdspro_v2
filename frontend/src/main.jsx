import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import RuntimeBoundary from './components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { bootstrap } from './app/bootstrap.js';
import { lazyFeature, prepareRoute } from './routes/components.js';
import { initializePreferences } from './core/preferences/index.js';
import { initializeLanguage, getSnapshot } from './core/i18n/index.js';

const {Component:App,load:loadApp}=lazyFeature(()=>import('./App.jsx'));
const {Component:PublicProfile,load:loadPublicProfile}=lazyFeature(()=>import('./views/account/PublicProfile/index.js'));

const root = createRoot(document.getElementById('root'));

async function start() {
  // Proof consumption is synchronous and precedes any asynchronous resource load.
  const publicRoute = location.pathname.match(/^\/u\/([a-z0-9][a-z0-9_]{2,31})\/?$/i);
  const runtime = publicRoute ? null : bootstrap();
  initializePreferences();
  // Proofs have already been consumed. Start code loading alongside language setup.
  void (publicRoute?loadPublicProfile():loadApp()).catch(()=>{});
  if(runtime)prepareRoute(runtime.initialPage);
  await initializeLanguage();
  root.render(<RuntimeBoundary>{publicRoute ? <PublicProfile username={publicRoute[1]}/> : <App runtime={runtime}/>}</RuntimeBoundary>);
}

void start().catch(() => {
  // Fail closed. Never display exception text, callback data or storage contents.
  root.render(<main role="alert" className="error">{getSnapshot().resources.errors.startup_failed}</main>);
});
