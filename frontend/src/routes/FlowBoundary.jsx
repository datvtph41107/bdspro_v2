import React, { useContext } from 'react';
import { FlowContext, useNavigation } from '../app/context.js';
import { flowFeatures } from './load.js';
import { pages } from './pages.js';

// Mounted outside the keyed screen boundary, but inside the owning layout.
// Only a route's declared flow is loaded and retained across its steps.
export default function FlowBoundary({ children }) {
  const { viewPage } = useNavigation();
  const control = useContext(FlowContext);
  const flow = pages[viewPage]?.flow;
  if (!flow) return children;
  const Provider = flowFeatures[flow].Component;
  return <Provider key={flow} startup={control.startup.current}>{children}</Provider>;
}
