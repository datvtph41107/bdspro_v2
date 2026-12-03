import { useEffect, useState } from 'react';
import { isValidFactorCode } from '../core/security/mfa-factor.js';
import { sameRecord, sessionKey } from '../core/session/session-store.js';
import { pages } from '../routes/pages.js';
import { useScopedRead } from './useScopedRead.js';

// Presentation gate, not authorization. Status reads share the canonical
// scoped lifecycle; factor drafts never leave the exact successful snapshot.
export function useStepUp({ page, pageRef, selection, selectedRef, enabled, onInvalidSession }) {
  const sensitivePage = pages[page]?.stepUp === true;
  const scopeKey = enabled && sensitivePage && selection
    ? JSON.stringify([page, sessionKey(selection)]) : null;
  const current = () => pageRef.current === page && sameRecord(selectedRef.current, selection);
  const read = useScopedRead({
    scopeKey,
    isCurrent: current,
    read: async ({signal, current: attemptCurrent}) => {
      const {mfaService} = await import('../services/mfaService.js');
      if (!attemptCurrent()) return null;
      const data = await mfaService.mfaStatus(selection.id, {signal});
      return {enabled: data.enabled};
    },
    onInvalidSession: () => onInvalidSession(selection),
  });

  const [draft, setDraft] = useState(null);
  const stepUp = read.data;
  const stepUpReady = Boolean(stepUp);
  // Discard old factor values, not merely their visible representation.
  useEffect(() => {
    setDraft(previous => previous?.snapshot === stepUp ? previous : null);
  }, [stepUp]);
  const activeDraft = stepUp && draft?.snapshot === stepUp ? draft : null;
  const factor = activeDraft?.factor ?? 'totp';
  const code = activeDraft?.code ?? '';
  function setFactor(value) {
    if (!read.isReady()) return;
    setDraft({snapshot: stepUp, factor: value, code: ''});
  }
  function setCode(value) {
    if (!read.isReady()) return;
    setDraft(previous => ({
      snapshot: stepUp,
      factor: previous?.snapshot === stepUp ? previous.factor : 'totp',
      code: value,
    }));
  }
  function retry() {
    setDraft(null);
    read.refresh();
  }

  function stepUpBody() {
    if (!stepUpReady || !read.isReady()) throw new Error('mfa_status_unavailable');
    if (stepUp.enabled && !isValidFactorCode(factor, code)) throw new Error('invalid_mfa_code');
    return stepUp.enabled ? {factor, code} : {};
  }

  return {
    sensitivePage, stepUp, stepUpReady,
    stepUpDisabled: sensitivePage && (!stepUpReady || (stepUp.enabled && !isValidFactorCode(factor, code))),
    stepUpBody, factor, setFactor, code, setCode, failed: Boolean(read.failure), retry,
  };
}
