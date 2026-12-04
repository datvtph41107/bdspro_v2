import { createContext, useContext } from 'react';
import { useSelector } from 'react-redux';
import { selectBusy } from '../redux/slices/operation.slice.js';
import { useSessionCandidates as useCandidates, useFeedback as useReduxFeedback } from '../redux/hooks.js';

export const NavigationContext = createContext(null);
export function useNavigation() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('Navigation provider missing');
  return value;
}

// Selected session data has one owner: the Redux store.
export { useSession } from '../redux/hooks.js';

// Inspection state is selected from Redux for the current route visit.
export function useSessionCandidates() {
  const { page, revision } = useNavigation();
  return useCandidates(page, revision);
}

// Commands retain the render scope in which they were acquired.
export const SessionActionsContext = createContext(null);
export function useSessionActions() {
  const value = useContext(SessionActionsContext);
  if (!value) throw new Error('Session actions provider missing');
  return value;
}

// Only the executable command belongs in Context; Redux owns admission.
export const OperationContext = createContext(null);
export function useOperation() {
  const perform = useContext(OperationContext);
  const busy = useSelector(selectBusy);
  if (!perform) throw new Error('Operation provider missing');
  return { busy, perform };
}

export function useFeedback() {
  const { page, revision } = useNavigation();
  return useReduxFeedback(page, revision);
}

// Shared non-credential authentication drafts and deadline are Redux state.
export { useAuth, useAccount, useClock } from '../redux/hooks.js';

// Flow lifecycle and internal proof-preserving transitions; not ordinary navigation.
export const FlowContext = createContext(null);
export function useFlowControl() {
  const value = useContext(FlowContext);
  if (!value) throw new Error('Flow provider missing');
  return value;
}

