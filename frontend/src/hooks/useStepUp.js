import { isValidFactorCode } from '../core/security/mfa-factor.js';
import { useEffect, useState } from 'react';
import { mfaService } from '../services/mfaService.js';
import { sameRecord } from '../core/session/session-store.js';
import { isSessionInvalid } from '../core/http/error.js';

const sensitivePages = new Set(['change-email', 'change-password', 'google-link', 'unlink-google', 'delete-account']);

// Presentation gate for sensitive forms, not server authorization.
// The request belongs to this page + selected session and is cancelled on change.
export function useStepUp({ page, pageRef, selection, selectedRef, onInvalidSession }) {
  const [stepUp, setStepUp] = useState(null);
  const [factor, setFactor] = useState('totp');
  const [code, setCode] = useState('');
  const [failed,setFailed]=useState(false);
  const [revision,setRevision]=useState(0);

  function resetStepUp() {
    setStepUp(null);
    setFailed(false);
    setFactor('totp');
    setCode('');
  }
  const sensitivePage = sensitivePages.has(page);
  const stepUpReady = sensitivePage && stepUp?.page === page && stepUp.revision === revision && sameRecord(stepUp.record, selection);
  const stepUpDisabled = sensitivePage && (!stepUpReady ||
    (stepUp.enabled && (!isValidFactorCode(factor, code))));

  useEffect(() => {
    resetStepUp();
    if (!sensitivePage || !selection) return;
    const record = selection;
    const controller = new AbortController();
    const isCurrent = () => !controller.signal.aborted &&
      pageRef.current === page && sameRecord(selectedRef.current, record);
    mfaService.mfaStatus(record.id, { signal: controller.signal }).then(data => {
      if (isCurrent()) setStepUp({ page, record, revision, enabled: data.enabled });
    }).catch(error => {
      if (!isCurrent()) return;
      setFailed(true);
      if (isSessionInvalid(error)) void onInvalidSession(record);
    });
    return () => controller.abort();
  }, [page, selection?.id, selection?.createdAt, selection?.user.id, selection?.mode,revision]);

  function stepUpBody() {
    if (!stepUpReady || pageRef.current !== page || !sameRecord(selectedRef.current, stepUp.record)) {
      throw new Error('mfa_status_unavailable');
    }
    if (stepUp.enabled && !isValidFactorCode(factor, code)) throw new Error('invalid_mfa_code');
    return stepUp.enabled ? { factor, code } : {};
  }

  return { sensitivePage, stepUp, stepUpReady, stepUpDisabled, stepUpBody, factor, setFactor, code, setCode, resetStepUp, failed, retry:()=>setRevision(value=>value+1) };
}
