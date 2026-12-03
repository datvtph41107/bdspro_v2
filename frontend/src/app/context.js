import { createContext, useContext } from 'react';

export const NavigationContext = createContext(null);
export function useNavigation() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('Navigation provider missing');
  return value;
}

// Selected session identity and server-confirmed profile only.
export const SessionContext = createContext(null);
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('Session provider missing');
  return value;
}

// Candidate metadata and chooser inspection state; not authentication evidence.
export const SessionCandidatesContext = createContext(null);
export function useSessionCandidates() {
  const value = useContext(SessionCandidatesContext);
  if (!value) throw new Error('Session candidates provider missing');
  return value;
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

// Shared sign-in address and remember preference only.
export const AuthContext = createContext(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('Auth provider missing');
  return value;
}

// Shared email-change address draft only; no mutation capabilities.
export const AccountContext = createContext(null);
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error('Account provider missing');
  return value;
}

// Flow lifecycle and internal proof-preserving transitions; not ordinary navigation.
export const FlowContext = createContext(null);
export function useFlowControl() {
  const value = useContext(FlowContext);
  if (!value) throw new Error('Flow provider missing');
  return value;
}

// Deadline policy only; ticking values belong to the active flow/view.
export const ClockContext = createContext(null);
export function useClock() {
  const value = useContext(ClockContext);
  if (!value) throw new Error('Clock provider missing');
  return value;
}
