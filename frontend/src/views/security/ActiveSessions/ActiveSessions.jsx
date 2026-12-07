import React, { useEffect, useMemo, useRef, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useAppStore } from '~/redux/hooks.ts';
import { sessionApi, useGetSessionsQuery } from '~/redux/api/session.api.ts';
import { isSessionInvalid } from '~/core/http/error.ts';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import ReadFailure from '~/components/ui/ReadFailure';
import { Button } from '~/components/ui/Button';
import { SettingGroup, SettingRow } from '~/components/ui/Settings';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { formatCopy, useLocale, useDateFormatter, requestErrorMessage } from '~/core/i18n/index.js';
import styles from './ActiveSessions.module.css';

function deviceName(agent = '',copy) {
  const os = /Windows/i.test(agent) ? 'Windows' : /iPhone|iPad/i.test(agent) ? 'iOS' :
    /Android/i.test(agent) ? 'Android' : /Macintosh|Mac OS/i.test(agent) ? 'macOS' :
    /Linux/i.test(agent) ? 'Linux' : '';
  const browser = /Edg(?:A|iOS)?\//i.test(agent) ? 'Edge' : /OPR\//i.test(agent) ? 'Opera' :
    /Firefox|FxiOS/i.test(agent) ? 'Firefox' : /PostmanRuntime/i.test(agent) ? 'Postman' :
    /Chrome|CriOS/i.test(agent) ? 'Chrome' : /Safari/i.test(agent) ? 'Safari' : copy.unknown_client;
  return os ? formatCopy(copy.deviceName,{browser,os}) : browser;
}

export default function ActiveSessions() {
  const heading = usePageCopy();
  const { revokeAction } = useSessionActions();
  const { busy } = useOperation();
  const { record, key: scopeKey, current, onInvalidSession } = useAccountScope();
  const store = useAppStore();
  const args = record && scopeKey !== null ? { sessionId: record.id, scopeKey } : skipToken;
  const query = useGetSessionsQuery(args, { refetchOnMountOrArgChange: true });
  const loading = query.isFetching || query.isLoading;
  const sessions = !loading && !query.isError ? query.currentData?.sessions ?? null : null;
  const failure = query.isError ? requestErrorMessage(query.error) : null;
  const handledInvalid = useRef(null);

  useEffect(() => {
    if (args === skipToken || !query.requestId || handledInvalid.current === query.requestId ||
        !isSessionInvalid(query.error) || !current()) return;
    const latest = sessionApi.endpoints.getSessions.select(args)(store.getState());
    if (!latest.isError || latest.requestId !== query.requestId || !isSessionInvalid(latest.error)) return;
    handledInvalid.current = query.requestId;
    void Promise.resolve().then(() => {
      if (current()) return onInvalidSession();
    }).catch(() => {
      if (current()) console.warn('BDSPro: session-list reconciliation failed.');
    });
  }, [args, query.requestId, query.error, current, onInvalidSession, store]);

  // RTK may structurally share equal arrays across different reads. Command
  // admission and confirmations belong to the exact originating request.
  function isReady() {
    if (args === skipToken || !sessions || !query.requestId || !current()) return false;
    const latest = sessionApi.endpoints.getSessions.select(args)(store.getState());
    return latest.isSuccess && latest.requestId === query.requestId &&
        latest.data?.sessions === sessions;
  }

  function refresh() {
    if (args === skipToken || !current() || query.isUninitialized) return;
    const latest = sessionApi.endpoints.getSessions.select(args)(store.getState());
    if (!latest.isUninitialized && latest.requestId === query.requestId) void query.refetch();
  }
  const ordered = useMemo(() => sessions?.slice().sort((a, b) =>
    Number(b.current) - Number(a.current) || Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt)
  ) ?? [], [sessions]);
  const { locale, resources } = useLocale();
  const copy = resources.security.ActiveSessions;
  const common = resources.common;
  const formatDate = useDateFormatter(locale);
  const [confirmation, setConfirmation] = useState(null);
  const activeConfirmation = sessions && confirmation?.snapshot === sessions &&
    confirmation.requestId === query.requestId ? confirmation : null;

  function confirmRevocation() {
    if (!activeConfirmation || !isReady() || busy) return;
    const { kind, id } = activeConfirmation;
    if (kind === 'one' && !sessions.some(item => item.id === id && !item.current)) return;
    if (kind === 'all' && !sessions.length) return;
    setConfirmation(null);
    return revokeAction(kind, id ?? null, refresh, isReady);
  }

  return (
    <section className={styles.page}>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <div className={styles.sessions} aria-busy={loading}>
        <ReadFailure failure={failure}/>
        {loading ? (
          <LoadingIndicator variant="skeleton" label={common.loading}/>
        ) : !sessions ? (
          <div className="stack">
            {!failure && <p role="status">{copy.session_list_not_loaded}</p>}
            <Button variant="neutral" size="sm" disabled={busy} onClick={refresh}>{common.retry}</Button>
          </div>
        ) : (
          <>
            <SettingGroup>
              {ordered.length === 0 ? <p className={styles.empty}>{copy.no_active_sessions_returned}</p> :
                ordered.map(item => (
                  <SettingRow
                    key={item.id}
                    title={deviceName(item.userAgent, copy)}
                    description={item.current ? copy.current : formatCopy(copy.lastAccessed, {
                      date: formatDate(item.lastSeenAt, 'date') || common.unknown,
                    })}
                    action={!item.current && (
                      <Button variant="neutral" size="sm" disabled={busy}
                        onClick={() => setConfirmation({ kind: 'one', id: item.id, snapshot: sessions, requestId: query.requestId })}>
                        {copy.revoke}
                      </Button>
                    )}
                  />
                ))}
            </SettingGroup>
            {ordered.length > 0 && (
              <div className={styles.actions}>
                <Button variant="neutral" size="sm" disabled={busy}
                  onClick={() => setConfirmation({ kind: 'all', snapshot: sessions, requestId: query.requestId })}>
                  {copy.sign_out_everywhere}
                </Button>
              </div>
            )}
          </>
        )}
        {activeConfirmation && (
          <ConfirmDialog
            title={activeConfirmation.kind === 'all' ? copy.confirmSignOutAll : copy.confirmRevokeSession}
            action={activeConfirmation.kind === 'all' ? copy.sign_out_everywhere : copy.revoke}
            busy={busy}
            cancel={() => setConfirmation(null)}
            confirm={confirmRevocation}
          />
        )}
      </div>
    </section>
  );
}
