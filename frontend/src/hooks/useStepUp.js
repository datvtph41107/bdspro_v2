import { useEffect, useState } from 'react';
import { mfaService } from '../services/mfaService.js';
import { sameRecord } from '../core/session/session-store.js';
import { message } from '../core/i18n/index.js';

const sensitivePages = new Set(['change-email', 'change-password', 'google-link', 'unlink-google', 'delete-account']);

// Presentation gate for sensitive forms, not server authorization.
// The request belongs to this page + selected session and is cancelled on change.
export function useStepUp({ page, pageRef, selection, selectedRef, factor, code, resetFactor, onFailure }) {
  const [stepUp, setStepUp] = useState(null);
  const sensitivePage = sensitivePages.has(page);
  const stepUpReady = sensitivePage && stepUp?.page === page && sameRecord(stepUp.record, selection);
  const stepUpDisabled = sensitivePage && (!stepUpReady ||
    (stepUp.enabled && (factor === 'totp' ? code.length !== 6 : ![26,32].includes(code.length))));

  useEffect(() => {
    setStepUp(null);
    resetFactor();
    if (!sensitivePage || !selection) return;
    const record = selection;
    const controller = new AbortController();
    const isCurrent = () => !controller.signal.aborted &&
      pageRef.current === page && sameRecord(selectedRef.current, record);
    mfaService.mfaStatus(record.id, { signal: controller.signal }).then(data => {
      if (isCurrent()) setStepUp({ page, record, sessionId: record.id, enabled: data.enabled });
    }).catch(() => {
      if (isCurrent()) onFailure(message('app.App.cannot_determine_mfa_status_return'));
    });
    return () => controller.abort();
  }, [page, selection?.id, selection?.createdAt]);

  function stepUpBody() {
    if (!stepUpReady || pageRef.current !== page || !sameRecord(selectedRef.current, stepUp.record)) {
      throw new Error('mfa_status_unavailable');
    }
    return stepUp.enabled ? { factor, code } : {};
  }

  return { sensitivePage, stepUp, stepUpReady, stepUpDisabled, stepUpBody, resetStepUp: () => setStepUp(null) };
}
