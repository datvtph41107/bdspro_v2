import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import RuntimeBoundary from './components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { consumeAuthProofs } from './core/security/auth-links.js';
import { lazyFeature } from './routes/lazy-feature.js';
import { publicRoutes, matchPublicRoute } from './routes/public.routes.js';
import { initializePreferences } from './core/preferences/index.js';
import { initializeLanguage, getSnapshot } from './core/i18n/index.js';

const {Component:App,load:loadApp}=lazyFeature(()=>import('./App.jsx'));
const {Component:PublicProfile,load:loadPublicProfile}=lazyFeature(publicRoutes[0].component);

const root = createRoot(document.getElementById('root'));

async function start() {
  // Proof consumption is synchronous and precedes any asynchronous resource load.
  const publicRoute = matchPublicRoute(location.pathname);
  const proofs = publicRoute ? null : consumeAuthProofs();
  initializePreferences();
  // Proofs have already been consumed. Start code loading alongside language setup.
  void (publicRoute?loadPublicProfile():loadApp()).catch(()=>{});
  const language = initializeLanguage();
  let runtime = null;
  if (!publicRoute) {
    const [{ bootstrap }, { prepareInitialRoute }] = await Promise.all([
      import('./app/bootstrap.js'),
      import('./routes/load.js'),
    ]);
    runtime = bootstrap(proofs);
    prepareInitialRoute(runtime.initialPage);
  }
  await language;
  root.render(<RuntimeBoundary>{publicRoute ? <PublicProfile username={publicRoute.username}/> : <App runtime={runtime}/>}</RuntimeBoundary>);
}

void start().catch(() => {
  // Fail closed. Never display exception text, callback data or storage contents.
  root.render(<main role="alert" className="error">{getSnapshot().resources.errors.startup_failed}</main>);
});
