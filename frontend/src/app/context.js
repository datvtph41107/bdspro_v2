import { useAppSelector } from '../redux/hooks.ts';
import { createContext, useContext } from 'react';
import { selectBusy } from '../redux/slices/operation.slice.ts';
import { useAction } from '../hooks/useAction.ts';
import { useNavigationActions } from '../routes/navigation.context.ts';
// Commands retain the render scope in which they were acquired.
/** @typedef {ReturnType<typeof import('./useSessionController.ts').useSessionController>['actions']} SessionActions */
/** @type {import('react').Context<SessionActions | null>} */
export const SessionActionsContext = createContext(null);
export function useSessionActions() {
  const value = useContext(SessionActionsContext);
  if (!value) throw new Error('Session actions provider missing');
  return value;
}

// Each caller binds the same Redux thunk. No operation provider or local lock.
export function useOperation() {
  const { checkSelected } = useSessionActions();
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const perform = useAction({ checkSelected, navigate });
  return { busy, perform };
}
