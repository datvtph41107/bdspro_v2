import { createContext, useContext } from 'react';

export const NavigationContext = createContext(null);
export function useNavigation() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('Navigation provider missing');
  return value;
}

export const SessionContext = createContext(null);
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('Session provider missing');
  return value;
}

export const FeedbackContext = createContext(null);
export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('Feedback provider missing');
  return value;
}

export const AuthContext = createContext(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('Auth provider missing');
  return value;
}

export const AccountContext = createContext(null);
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error('Account provider missing');
  return value;
}

export const FlowContext = createContext(null);

export const ClockContext = createContext(null);
export function useClock() {
  const value = useContext(ClockContext);
  if (!value) throw new Error('Clock provider missing');
  return value;
}
