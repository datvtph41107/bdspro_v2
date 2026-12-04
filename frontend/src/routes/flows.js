import { FlowKind } from '../config/route.constants.js';

// The declaration owns both runtime loader and its manifest entry.
export const flows = Object.freeze({
  [FlowKind.Login]: { entry: 'src/app/flows/LoginFlow.jsx', component: () => import('../app/flows/LoginFlow.jsx') },
  [FlowKind.Recovery]: { entry: 'src/app/flows/RecoveryFlow.jsx', component: () => import('../app/flows/RecoveryFlow.jsx') },
  [FlowKind.Email]: { entry: 'src/app/flows/EmailFlow.jsx', component: () => import('../app/flows/EmailFlow.jsx') },
  [FlowKind.Google]: { entry: 'src/app/flows/GoogleFlow.jsx', component: () => import('../app/flows/GoogleFlow.jsx') },
});
