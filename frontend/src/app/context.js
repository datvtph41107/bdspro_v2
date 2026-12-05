import { useAppSelector } from '../redux/hooks.ts';
import { createContext, useContext } from 'react';
import { selectBusy } from '../redux/slices/operation.slice.ts';
// Commands retain the render scope in which they were acquired.
/** @typedef {ReturnType<typeof import('./useSessionController.js').useSessionController>['actions']} SessionActions */
/** @type {import('react').Context<SessionActions | null>} */
export const SessionActionsContext = createContext(null);
export function useSessionActions() {
  const value = useContext(SessionActionsContext);
  if (!value) throw new Error('Session actions provider missing');
  return value;
}

// Only the executable command belongs in Context; Redux owns admission.
/** @typedef {ReturnType<typeof import('../hooks/useAction.js').useAction>['perform']} PerformOperation */
/** @type {import('react').Context<PerformOperation | null>} */
export const OperationContext = createContext(null);
export function useOperation() {
  const perform = useContext(OperationContext);
  const busy = useAppSelector(selectBusy);
  if (!perform) throw new Error('Operation provider missing');
  return { busy, perform };
}

