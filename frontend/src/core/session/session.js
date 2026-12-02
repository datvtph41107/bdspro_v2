import { sessionConfig } from '../../config/session.config.js';
import { isSessionInvalid } from '../http/error.js';
import { records, saveRecord, removeRecord, sameRecord, matchesSession, subscribeSessionChanges } from './session-store.js';
import { rememberAccount, removeRememberedAccounts } from './remembered-accounts.js';

// Inject server operations; the core never imports React, routes or services.
export function createSessionRuntime({ readSession, sendActivity }) {
  async function inspect(record) {
    try {
      const result = await readSession(record.id);
      return matchesSession(record, result.session)
        ? { kind: 'valid', result }
        : { kind: 'invalid', reason: 'unknown_or_invalid' };
    } catch (error) {
      return isSessionInvalid(error)
        ? { kind: 'invalid', reason: error.body?.reason, error }
        : { kind: 'unavailable', error };
    }
  }

  function forget(record, reason) {
    removeRecord(record);
    if (reason === 'account_deleted') {
      removeRememberedAccounts(account => account.id === record.user.id);
      return;
    }
    if (!records().some(candidate => candidate.user.id === record.user.id)) {
      rememberAccount(record.user, ['logout','logout_all'].includes(reason) ? 'signed_out' : 'expired');
    }
  }

  async function accept(data) {
    if (data?.transport !== 'cookie' || !data.session || !data.user) {
      throw new Error('cookie_transport_unavailable');
    }
    const record = {
      id: data.session.id, createdAt: data.session.createdAt, mode: data.session.mode,
      user: { id: data.user.id, email: data.user.email, displayName: data.user.displayName },
    };
    saveRecord(record);
    try {
      const status = await readSession(record.id);
      if (!matchesSession(record, status.session)) throw new Error('session_identity_mismatch');
    } catch (error) {
      if (error.status === 401 || error.message === 'session_identity_mismatch') removeRecord(record);
      throw error;
    }
    rememberAccount(record.user, 'active');
    return record;
  }

  async function verifyCandidates({ current, onInvalid }) {
    await Promise.all(records().map(async record => {
      if (sameRecord(current(), record)) return;
      const result = await inspect(record);
      if (result.kind === 'invalid') onInvalid(record, result.reason);
    }));
  }

  // A single monitor per mounted application; focus and cross-tab notifications
  // are invalidation hints, never authentication evidence or session activity.
  function monitor({ current, checkSelected, checkCandidates, shouldCheckCandidates, onRegistryChange }) {
    let stopped = false, checking = false, pending = false;
    async function check(force = false) {
      if (stopped || document.visibilityState === 'hidden') return;
      if (checking) { pending = pending || force; return; }
      checking = true;
      try {
        const record = current();
        if (record) await checkSelected(record);
        if (!stopped && shouldCheckCandidates()) await checkCandidates();
      } finally {
        checking = false;
        if (pending && !stopped) { pending = false; void check(true); }
      }
    }
    const recheck = () => { onRegistryChange(); void check(true); };
    const timer = setInterval(() => { void check(); }, sessionConfig.pollInterval);
    window.addEventListener('focus', recheck);
    document.addEventListener('visibilitychange', recheck);
    const unsubscribe = subscribeSessionChanges(recheck);
    void check(true);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener('focus', recheck);
      document.removeEventListener('visibilitychange', recheck);
      unsubscribe();
    };
  }

  function trackActivity({ current, enabled, onError }) {
    let last = 0, previous = null;
    function activity(event) {
      const record = current();
      if (!record || !event.isTrusted || document.visibilityState !== 'visible' || !enabled()) return;
      if (!sameRecord(previous, record)) { previous = record; last = 0; }
      const now = Date.now();
      if (now - last < sessionConfig.activityInterval) return;
      last = now;
      sendActivity(record.id).catch(error => onError(record, error));
    }
    window.addEventListener('pointerdown', activity);
    window.addEventListener('keydown', activity);
    return () => {
      window.removeEventListener('pointerdown', activity);
      window.removeEventListener('keydown', activity);
    };
  }
  return Object.freeze({ inspect, forget, accept, verifyCandidates, monitor, trackActivity });
}
