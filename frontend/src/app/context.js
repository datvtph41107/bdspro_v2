import { createContext, useContext } from 'react';
import { useSessionCandidates as useCandidates } from '../redux/hooks.js';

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

// Exclusive operation admission and busy status, independent of feedback.
export const OperationContext = createContext(null);
export function useOperation() {
  const value = useContext(OperationContext);
  if (!value) throw new Error('Operation provider missing');
  return value;
}

// Presentation feedback and field errors, not operation admission.
export const FeedbackContext = createContext(null);
export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('Feedback provider missing');
  return value;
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

