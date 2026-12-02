import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/patterns.css';
import App from './App.jsx';
import PublicProfile from './views/account/PublicProfile/index.js';
import { bootstrap } from './app/bootstrap.js';
import { initializeLanguage } from './core/i18n/index.js';

const root=createRoot(document.getElementById('root'));
// Public profile rendering deliberately does not restore or select a browser session.
const publicRoute=location.pathname.match(/^\/u\/([a-z0-9][a-z0-9_]{2,31})\/?$/i);
const runtime=publicRoute?null:bootstrap(); // Consume callback proof before awaiting resources.
void initializeLanguage().then(()=>{
  if(publicRoute)root.render(<PublicProfile username={publicRoute[1]}/>);
  else root.render(<App runtime={runtime}/>);
});
