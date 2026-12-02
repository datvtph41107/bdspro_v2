import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '../core/i18n/index.js';
import { isSessionInvalid } from '../core/http/error.js';
import { sameRecord, sessionKey } from '../core/session/session-store.js';

const readers = {
  'authorized-apps': async()=> (await import('../services/accountService.js')).accountService.signInMethods,
  'sessions': async()=> (await import('../services/sessionService.js')).sessionService.sessions,
  'mfa-settings': async()=> (await import('../services/mfaService.js')).mfaService.mfaStatus,
};

// These account pages have one active read at a time. No cached authorization.
export function useAccountRead({ page, pageRef, selection, selectedRef, enabled, onInvalidSession }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const invalid = useRef(onInvalidSession);
  invalid.current = onInvalidSession;
  const reader = readers[page];
  const active = Boolean(reader && selection && enabled);
  const scope = active ? JSON.stringify([page, sessionKey(selection), revision]) : null;

  useEffect(() => {
    setResult(null);
    if (!active) return;
    const record = selection;
    const controller = new AbortController();
    const current = () => !controller.signal.aborted &&
      pageRef.current === page && sameRecord(selectedRef.current, record);
    reader().then(read=>current()?read(record.id,{signal:controller.signal}):null).then(data => {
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
