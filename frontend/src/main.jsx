import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import RuntimeBoundary from './components/ui/RuntimeBoundary/index.js';
import LoadingIndicator from './components/ui/LoadingIndicator/index.js';
import { consumeAuthProofs } from './core/security/auth-links.js';
import { lazyFeature } from './app/lazy-feature.js';
import { matchPublicRoute } from './routes/public-entry.js';
import { initializePreferences } from './core/preferences/index.js';
import { initializeLanguage, getSnapshot } from './core/i18n/index.js';

const application = lazyFeature(() => import('./App.jsx'));

const root = createRoot(document.getElementById('root'));

async function start() {
  // Proof consumption is synchronous and precedes any asynchronous resource load.
  const publicRoute = matchPublicRoute(location.pathname);
  const proofs = publicRoute ? null : consumeAuthProofs();
  initializePreferences();
  root.render(<LoadingIndicator variant="screen"/>);
  // Proofs have already been consumed. Start code loading alongside language setup.
  const entry = publicRoute ? lazyFeature(publicRoute.route.component) : application;
  void entry.load().catch(() => {});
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
  const Entry = entry.Component;
  const props = publicRoute ? publicRoute.params : { runtime };
  root.render(<RuntimeBoundary fallback={<LoadingIndicator variant="screen"/>}><Entry {...props}/></RuntimeBoundary>);
}

void start().catch(() => {
  // Fail closed. Never display exception text, callback data or storage contents.
  root.render(<main role="alert" className="error">{getSnapshot().resources.errors.startup_failed}</main>);
});
