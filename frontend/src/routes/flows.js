// The declaration owns both runtime loader and its manifest entry.
export const flows = Object.freeze({
  login: { entry: 'src/app/flows/LoginFlow.jsx', component: () => import('../app/flows/LoginFlow.jsx') },
  recovery: { entry: 'src/app/flows/RecoveryFlow.jsx', component: () => import('../app/flows/RecoveryFlow.jsx') },
  email: { entry: 'src/app/flows/EmailFlow.jsx', component: () => import('../app/flows/EmailFlow.jsx') },
  google: { entry: 'src/app/flows/GoogleFlow.jsx', component: () => import('../app/flows/GoogleFlow.jsx') },
});
