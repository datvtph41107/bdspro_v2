import { createContext, useContext } from 'react';

/** @typedef {ReturnType<typeof import('./useRouteNavigation.ts').useRouteNavigation>} RouteNavigation */
/** @typedef {Omit<RouteNavigation, 'onBack'> & {navigate: RouteNavigation['commitRoute'], backToAccount: () => void, viewPage: string, displayPage: string}} Navigation */
/** @type {import('react').Context<Navigation | null>} */
export const NavigationContext = createContext(null);
export function useNavigation() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('Navigation provider missing');
  return value;
}
