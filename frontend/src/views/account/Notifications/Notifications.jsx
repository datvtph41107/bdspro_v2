import React, { useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useAppDispatch } from '~/redux/hooks.ts';
import { notificationApi, useGetNotificationPreferencesQuery } from '~/redux/api/notification.api.ts';
import { notificationService } from '~/services/notificationService.ts';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { useQueryRead } from '~/hooks/useQueryRead.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { useOperation } from '~/app/context.js';
import { useLocale, translate, renderMessage } from '~/core/i18n/index.js';
import { isSessionInvalid, isMutationOutcomeUnknown } from '~/core/http/error.ts';
import { Button } from '~/components/ui/Button';
import { Checkbox } from '~/components/ui/Input';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import styles from './Notifications.module.css';

const channels = ['email', 'inApp'];

export default function Notifications() {
  const heading = usePageCopy();
  const { busy, perform } = useOperation();
  const { record, cacheKey: scopeKey, current, onInvalidSession } = useAccountScope();
  const sessionId = record?.id;
  const dispatch = useAppDispatch();
  const snapshot = useLocale();
  const { common, account: { Notifications: copy } } = snapshot.resources;
  const [saveState, setSaveState] = useState('idle');

  // The server catalog and the confirmed response own preference values.
  // This page has no editable copy, optimistic state or bulk-save command.
  const args = scopeKey !== null && sessionId ? { sessionId, scopeKey } : skipToken;
  const query = useGetNotificationPreferencesQuery(args, { refetchOnMountOrArgChange: 60 });
  const { data, loading, refreshing, failure: readError, isReady, refresh: refreshRead } = useQueryRead({
    args, query,
    select: notificationApi.endpoints.getNotificationPreferences.select(args),
    current, onInvalidSession, retainWhileFetching: true,
  });

  const groups = useMemo(() => {
    const grouped = new Map();
    for (const item of data?.preferences ?? []) {
      if (!grouped.has(item.group)) grouped.set(item.group, []);
      grouped.get(item.group).push(item);
    }
    return [...grouped];
  }, [data]);

  function localized(key, fallback) {
    const label = translate(key, undefined, snapshot);
    return label === key ? fallback : label;
  }

  function refresh() {
    if (busy) return;
    if (refreshRead()) setSaveState('idle');
  }

  function update(topic, channel, enabled) {
    if (busy || args === skipToken || !isReady()) return;
    const item = data?.preferences.find(preference => preference.topic === topic);
    if (!item || !channels.includes(channel) || item[channel] === enabled) return;

    return perform(async () => {
      if (!isReady()) return staleOperation;
      setSaveState('saving');
      let needsReconciliation = false;
      try {
        const value = await notificationService.update({ topic, channel, enabled }, sessionId);
        if (!isReady()) {
          needsReconciliation = true;
          return staleOperation;
        }
        dispatch(notificationApi.util.updateQueryData('getNotificationPreferences', args, () => value));
        setSaveState('saved');
      } catch (error) {
        // A lost or malformed acknowledgement may follow a committed write.
        // Read authoritative state again; never automatically replay a write.
        needsReconciliation = isMutationOutcomeUnknown(error);
        if (!current() && !isSessionInvalid(error)) return staleOperation;
        throw error;
      } finally {
        if (needsReconciliation) {
          dispatch(notificationApi.util.invalidateTags([{ type: 'NotificationPreferences', id: sessionId }]));
        }
        if (current()) setSaveState(previous => previous === 'saving' ? 'idle' : previous);
      }
    }, undefined, { isCurrent: isReady });
  }

  return <div className={styles.page}>
    <PageHeading {...heading}/>
    <PageFeedback/>

    <section className={styles.section} aria-labelledby="notification-preferences-heading">
      <div className={styles.sectionHeader}>
        <div>
          <h3 id="notification-preferences-heading">{copy.settings}</h3>
          <p className={styles.description}>{copy.settingsDescription}</p>
        </div>
        <Button variant="secondary" size="sm" disabled={busy || loading || refreshing || args === skipToken}
          onClick={refresh}>{common.refresh}</Button>
      </div>

      {data && <div className={styles.delivery} id="notification-delivery-status">
        <strong>{data.deliveryAvailable ? copy.deliveryAvailableTitle : copy.deliveryUnavailableTitle}</strong>
        <p>{data.deliveryAvailable ? copy.deliveryAvailableDescription : copy.deliveryUnavailableDescription}</p>
      </div>}

      <div aria-busy={loading || refreshing || saveState === 'saving'}>
        {refreshing && <LoadingIndicator variant="inline" label={copy.loading_preferences}/>}
        {loading ? <LoadingIndicator variant="skeleton" shape="table" label={copy.loading_preferences}/>
          : readError ? <div className={styles.empty}>
              <p role="alert">{renderMessage(readError, snapshot)}</p>
            </div>
          : !data ? <p className={styles.empty} role="status">{copy.could_not_load_preferences}</p>
          : groups.length === 0 ? <p className={styles.empty} role="status">{copy.noPreferences}</p>
          : <div className={styles.tableWrap} tabIndex={0} role="region"
              aria-labelledby="notification-preferences-heading">
              <table className={styles.table} aria-describedby="notification-delivery-status">
                <colgroup><col className={styles.eventColumn}/><col/><col/></colgroup>
                <thead><tr>
                  <th scope="col">{copy.event}</th>
                  <th scope="col">{copy.email}</th>
                  <th scope="col">{copy.in_app}</th>
                </tr></thead>
                {groups.map(([group, items]) => <tbody key={group}>
                  <tr className={styles.group}>
                    <th scope="rowgroup" colSpan={3}>{localized('notification.groups.' + group, group)}</th>
                  </tr>
                  {items.map(item => {
                    const label = localized('notification.topics.' + item.topic, item.label);
                    return <tr key={item.topic}>
                      <th scope="row">{label}</th>
                      {channels.map(channel => <td key={channel}>
                        <label className={styles.choice}>
                          <Checkbox aria-label={label + ' — ' + (channel === 'email' ? copy.email : copy.in_app)}
                            checked={item[channel]} disabled={busy || loading || refreshing}
                            onChange={event => void update(item.topic, channel, event.target.checked)}/>
                        </label>
                      </td>)}
                    </tr>;
                  })}
                </tbody>)}
              </table>
            </div>}
      </div>
      {data && groups.length > 0 && <p className={styles.saveStatus} role="status" aria-live="polite">
        {saveState === 'saving' ? copy.saving : saveState === 'saved' ? copy.saved : copy.autoSave}
      </p>}
    </section>

    <section className={styles.section} aria-labelledby="notification-security-heading">
      <div>
        <h3 id="notification-security-heading">{copy.securityTitle}</h3>
        <p className={styles.description}>{copy.securityDescription}</p>
      </div>
      <div className={styles.securityList}>
        <div className={styles.securityRow}>
          <div><h4>{copy.verificationTitle}</h4><p>{copy.verificationDescription}</p></div>
          <span className={styles.channel}>{copy.email}</span>
        </div>
        <div className={styles.securityRow}>
          <div><h4>{copy.accountActivityTitle}</h4><p>{copy.accountActivityDescription}</p></div>
          <span className={styles.channel}>{copy.email}</span>
        </div>
      </div>
    </section>
  </div>;
}
