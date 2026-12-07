import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import React, { useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { sessionApi, useGetSessionsQuery } from '~/redux/api/session.api.ts';
import { useQueryRead } from '~/hooks/useQueryRead.ts';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import ReadFailure from '~/components/ui/ReadFailure';
import { Button } from '~/components/ui/Button';
import { SettingGroup, SettingRow } from '~/components/ui/Settings';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { useSessionActions } from '~/app/context.js';
import { formatCopy, useLocale, useDateFormatter } from '~/core/i18n/index.js';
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
  const busy = useAppSelector(selectBusy);
  const { record, cacheKey: scopeKey, current, onInvalidSession } = useAccountScope();
  const args = record && scopeKey !== null ? { sessionId: record.id, scopeKey } : skipToken;
  const query = useGetSessionsQuery(args, { refetchOnMountOrArgChange: 15 });
  const {data,loading,refreshing,failure,isReady,refresh,requestId}=useQueryRead({
    args,query,
    select:sessionApi.endpoints.getSessions.select(args),
    current,onInvalidSession,retainWhileFetching:true,
  });
  const sessions=data?.sessions??null;
  const ordered = useMemo(() => sessions?.slice().sort((a, b) =>
    Number(b.current) - Number(a.current) || Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt)
  ) ?? [], [sessions]);
  const hasOtherSessions = ordered.some(item => !item.current);
  const { locale, resources } = useLocale();
  const copy = resources.security.ActiveSessions;
  const common = resources.common;
  const formatDate = useDateFormatter(locale);
  const [confirmation, setConfirmation] = useState(null);
  const activeConfirmation = !refreshing && sessions && confirmation?.snapshot === sessions &&
    confirmation.requestId === requestId &&
    (confirmation.kind === 'others' ? hasOtherSessions :
      sessions.some(item => item.id === confirmation.id && !item.current)) ? confirmation : null;

  function confirmRevocation() {
    if (!activeConfirmation || !isReady() || busy) return;
    const { kind, id } = activeConfirmation;
    if (kind === 'one' && !sessions.some(item => item.id === id && !item.current)) return;
    if (kind === 'others' && !hasOtherSessions) return;
    setConfirmation(null);
    return revokeAction(kind, id ?? null, isReady);
  }

  return (
    <section className={styles.page}>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <div className={styles.sessions} aria-busy={loading || refreshing}>
        {refreshing && <LoadingIndicator variant="inline" label={common.loading}/>}
        <ReadFailure failure={failure}/>
        {loading ? (
          <LoadingIndicator variant="skeleton" shape="list" label={common.loading}/>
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
                      <Button variant="neutral" size="sm" disabled={busy || refreshing}
                        onClick={() => setConfirmation({ kind: 'one', id: item.id, snapshot: sessions, requestId: requestId })}>
                        {copy.revoke}
                      </Button>
                    )}
                  />
                ))}
            </SettingGroup>
            {hasOtherSessions && (
              <div className={styles.actions}>
                <Button variant="neutral" size="sm" disabled={busy || refreshing}
                  onClick={() => setConfirmation({ kind: 'others', snapshot: sessions, requestId: requestId })}>
                  {copy.revoke_all_other_sessions}
                </Button>
              </div>
            )}
          </>
        )}
        {activeConfirmation && (
          <ConfirmDialog
            title={activeConfirmation.kind === 'others' ? copy.confirmRevokeOthers : copy.confirmRevokeSession}
            action={activeConfirmation.kind === 'others' ? copy.revoke_all_other_sessions : copy.revoke}
            busy={busy}
            cancel={() => setConfirmation(null)}
            confirm={confirmRevocation}
          />
        )}
      </div>
    </section>
  );
}
