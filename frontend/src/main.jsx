import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/patterns.css';
import App from './App.jsx';
import { bootstrap } from './app/bootstrap.js';

createRoot(document.getElementById('root')).render(<App runtime={bootstrap()} />);
