import { routePublic } from '../config/routes.config.js';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useCooldown } from '../hooks/useCountdown.js';

// Application-level drafts and flow lifecycle. Individual flows still own
// their credentials, proof state and operation continuations.
export function useFlowController(runtime, transition) {
  const [email, setEmail] = useState(runtime.initialRegistrationLink?.email || runtime.initialResetLink?.email || '');
  const [staySignedIn, setStaySignedIn] = useState(runtime.initialCallback?.from === 'register');
  const [newEmail, setNewEmail] = useState('');
  const control = useRef({ cancel: { current: null }, startup: { current: runtime } }).current;
  const clock = useCooldown();
  const { clearCountdown } = clock;

  const clearProof = useCallback(() => {
    control.cancel.current?.();
    control.startup.current = {};
    setNewEmail('');
    clearCountdown();
  }, [control, clearCountdown]);

  // Only ordinary navigation resets these preferences, not proof transitions.
  const resetNavigationDraft = useCallback(next => {
    setStaySignedIn(next === routePublic.signUp.id);
    if (next === routePublic.forgotPassword.id) setEmail(value => value.includes('@') ? value : '');
  }, []);

  const auth = useMemo(() => ({ email, setEmail, staySignedIn, setStaySignedIn }), [email, staySignedIn]);
  const account = useMemo(() => ({ newEmail, setNewEmail }), [newEmail]);
  const flow = useMemo(() => ({ ...control, clearProof, transition }), [control, clearProof, transition]);

  return { auth, account, clock, flow, resetNavigationDraft };
}
