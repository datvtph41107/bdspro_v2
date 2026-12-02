import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '../core/i18n/index.js';
import { isSessionInvalid } from '../core/http/error.js';
import { sameRecord } from '../core/session/session-store.js';
import { accountService } from '../services/accountService.js';
import { sessionService } from '../services/sessionService.js';
import { mfaService } from '../services/mfaService.js';

const readers = {
  'authorized-apps': accountService.signInMethods,
  'sessions': sessionService.sessions,
  'mfa-settings': mfaService.mfaStatus,
};

// These account pages have one active read at a time. No cached authorization.
export function useAccountRead({ page, pageRef, selection, selectedRef, enabled, onInvalidSession }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const invalid = useRef(onInvalidSession);
  invalid.current = onInvalidSession;
  const reader = readers[page];
  const active = Boolean(reader && selection && enabled);
  const scope = active ? JSON.stringify([page, selection.id, selection.createdAt, selection.user.id, selection.mode, revision]) : null;

  useEffect(() => {
    setResult(null);
    if (!active) return;
    const record = selection;
    const controller = new AbortController();
    const current = () => !controller.signal.aborted &&
      pageRef.current === page && sameRecord(selectedRef.current, record);
    reader(record.id, { signal: controller.signal }).then(data => {
      if (current()) setResult({ scope, data, failure: null });
    }).catch(error => {
      if (!current()) return;
      setResult({ scope, data: null, failure: errorMessage(error.code || error.message, error.status) });
      if (isSessionInvalid(error)) void invalid.current(record);
    });
    return () => controller.abort();
  }, [scope]);

  const value = active && result?.scope === scope ? result : null;
  return {
    data: value?.data ?? null,
    loading: active && !value,
    failure: value?.failure ?? null,
    refresh: () => setRevision(value => value + 1),
  };
}
