import React from 'react';
import { useNavigation, useSession, useFeedback } from '../app/context.js';
import { useStepUp } from '../hooks/useStepUp.js';
import StepUpFields from '../views/security/components/StepUpFields/index.js';

// Only sensitive route modules initialize this hook. Factor/code never enter
// the application-wide identity context or navigation history.
export function useSensitiveAction() {
  const { page, pageRef } = useNavigation();
  const { selection, selectedRef, user, checkSelected } = useSession();
  const { busy } = useFeedback();
  const state = useStepUp({
    page, pageRef, selection, selectedRef, enabled: Boolean(user),
    onInvalidSession: record => checkSelected(record, true),
  });
  const fields = state.sensitivePage ? <StepUpFields stepUpReady={state.stepUpReady} stepUp={state.stepUp}
    mfaFactor={state.factor} mfaCode={state.code} setMFAFactor={state.setFactor}
    setMFACode={state.setCode} busy={busy} failed={state.failed} retry={state.retry}/> : null;
  return {
    fields, disabled: state.stepUpDisabled,
    proof: { body: state.stepUpBody, clearCode: () => state.setCode('') },
  };
}
