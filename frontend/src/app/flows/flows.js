import { FlowKind } from '../../config/route.constants.js';
import { lazyFeature } from '../lazy-feature.js';

// The declaration owns both runtime loader and its manifest entry.
export const flows = Object.freeze({
  [FlowKind.Login]: { entry: 'src/app/flows/LoginFlow.jsx', component: () => import('./LoginFlow.jsx') },
  [FlowKind.Recovery]: { entry: 'src/app/flows/RecoveryFlow.jsx', component: () => import('./RecoveryFlow.jsx') },
  [FlowKind.Email]: { entry: 'src/app/flows/EmailFlow.jsx', component: () => import('./EmailFlow.jsx') },
  [FlowKind.Google]: { entry: 'src/app/flows/GoogleFlow.jsx', component: () => import('./GoogleFlow.jsx') },
});

export const flowFeatures = Object.freeze(Object.fromEntries(
    Object.entries(flows).map(([id, flow]) => [id, lazyFeature(flow.component)]),
));
