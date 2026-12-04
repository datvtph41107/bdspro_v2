import { useEffect, useState } from 'react';
import { isValidFactorCode } from '../core/security/mfa-factor.js';
import { routePrivate } from '../config/routes.config.js';
import { useAccountRead } from './useAccountRead.js';

const sensitivePages = new Set([
    routePrivate.googleLink.id,
    routePrivate.deleteAccount.id,
    routePrivate.googleUnlink.id,
    routePrivate.changeEmail.id,
    routePrivate.changePassword.id,
]);

const readMFAStatus = async () => {
  const { mfaService } = await import('../services/mfaService.js');
  return async (sessionId, options) => {
    const data = await mfaService.mfaStatus(sessionId, options);
    return {enabled: data.enabled};
  };
};

// Presentation gate, not authorization. Status reads share the canonical
// scoped lifecycle; factor drafts never leave the exact successful snapshot.
export function useStepUp({ page, enabled }) {
  const sensitivePage = sensitivePages.has(page);
  const read = useAccountRead({
    enabled: enabled && sensitivePage,
    reader: readMFAStatus,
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
    if (read.refresh()) setDraft(null);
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
