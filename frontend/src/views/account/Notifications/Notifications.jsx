import { useAppDispatch, useAppStore } from '~/redux/hooks.ts';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useMemo, useState } from 'react';
import { useQuerySessionReconciliation } from '~/hooks/useQuerySessionReconciliation.ts';
import { skipToken } from '@reduxjs/toolkit/query';
import { notificationApi, useGetNotificationPreferencesQuery } from '~/redux/api/notification.api.ts';
import { useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { useLocale, translate, renderMessage, requestErrorMessage } from '../../../core/i18n/index.js';
import { isSessionInvalid } from '../../../core/http/error.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { Button } from '../../../components/ui/Button/index.js';
import { Checkbox } from '../../../components/ui/Input/index.js';
import { notificationService } from '../../../services/notificationService.ts';
import styles from './Notifications.module.css';
function IntegrationLogo({kind}){
  if(kind==='slack')return <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><g strokeWidth="7" strokeLinecap="round"><path stroke="#36c5f0" d="M17 5v12M5 17h5"/><path stroke="#2eb67d" d="M31 5v12M38 17h5"/><path stroke="#ecb22e" d="M31 31v12M38 31h5"/><path stroke="#e01e5a" d="M17 31v12M5 31h5"/></g></svg>;
  return <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="30" cy="11" r="8" fill="#7775df"/><circle cx="41" cy="15" r="5" fill="#514db4"/><rect x="24" y="21" width="17" height="21" rx="7" fill="#7775df"/><rect x="5" y="16" width="26" height="26" rx="4" fill="#4b4aaf"/><path d="M11 23h14M18 23v12" stroke="white" strokeWidth="3" fill="none"/></svg>;
}
function IntegrationCard({kind,title,description,copy}){
  return <article className={styles.card}><div className={styles.cardHeader}><span className={styles.logo}><IntegrationLogo kind={kind}/></span><span className={styles.status}>{copy.not_set_up}</span></div>
    <h4>{title}</h4><p>{description}</p>
    <Button variant="link" disabled title={copy.integration_is_not_implemented_yet}>{copy.install}</Button><small>{copy.not_available_yet}</small>
  </article>;
}

export default function Notifications() {
  const heading = usePageCopy();
  const { busy, perform } = useOperation();
  const { record, cacheKey: scopeKey, current, onInvalidSession } = useAccountScope();
  const sessionId = record?.id;
  const store = useAppStore();
  const dispatch = useAppDispatch();
  const snapshot=useLocale(), resources=snapshot.resources, common=resources.common, copy=resources.account.Notifications;
  const t=key=>translate(key,undefined,snapshot);
  const labelFor=item=>{const key='notification.topics.'+item.topic;const label=t(key);return label===key?item.label:label};
  const groupFor=group=>{const key='notification.groups.'+group;const label=t(key);return label===key?group:label};
  const [saved,setSaved]=useState(false);
  // Cache identity is the confirmed session; command admission is visit-scoped.
  // Never display old data while a requested refresh is pending or failed.
  const args = scopeKey !== null && sessionId ? { sessionId, scopeKey } : skipToken;
  const query = useGetNotificationPreferencesQuery(args, { refetchOnMountOrArgChange: 60 });
  const loading = query.isFetching || query.isLoading;
  const data = !loading && !query.isError ? query.currentData : undefined;
  const readError = query.isError ? requestErrorMessage(query.error) : null;
  useQuerySessionReconciliation({
    requestId: query.requestId,
    error: query.error,
    current: () => args !== skipToken && current(),
    latest: () => notificationApi.endpoints.getNotificationPreferences.select(args)(store.getState()),
    onInvalidSession,
  });

  function isReady() {
    if (args === skipToken || !data || !current()) return false;
    const latest = notificationApi.endpoints.getNotificationPreferences.select(args)(store.getState());
    return latest.isSuccess && latest.requestId === query.requestId && latest.data === data;
  }

  function refresh(){
    if(args===skipToken||!current()||query.isUninitialized)return;
    const latest=notificationApi.endpoints.getNotificationPreferences.select(args)(store.getState());
    if(latest.isUninitialized||latest.requestId!==query.requestId)return;
    setSaved(false);
    void query.refetch();
  }
  function update(topic,channel,enabled){
    if (busy || !data || !isReady()) return;
    return perform(async()=>{
      if (!isReady()) return staleOperation;
      setSaved(false);
      let cacheUpdated = false;
      try{
        const value=await notificationService.update({topic,channel,enabled},sessionId);
        if (!isReady()) return staleOperation;
        dispatch(notificationApi.util.updateQueryData('getNotificationPreferences', args, () => value));
        cacheUpdated = true;
        setSaved(true);
      }catch(error){
        // A lost/malformed acknowledgement can follow a committed write.
        // Reconcile by reading, never replay the mutation.
        if(!current()&&!isSessionInvalid(error))return staleOperation;
        throw error;
      }finally{
        // Even a lost acknowledgement or superseded visit may have committed.
        if(!cacheUpdated)dispatch(notificationApi.util.invalidateTags([{type:'NotificationPreferences',id:sessionId}]));
      }
    }, undefined, { isCurrent: isReady });
  }
  // Group once per immutable response, not once per group on every render.
  const groups = useMemo(() => {
    const grouped = new Map();
    for (const item of data?.preferences ?? []) {
      if (!grouped.has(item.group)) grouped.set(item.group, []);
      grouped.get(item.group).push(item);
    }
    return [...grouped];
  }, [data]);
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <div className={styles.page}>
    <section><h3>{copy.notification_chat_integrations}</h3><p>{copy.apps_you_can_connect_bdspro}</p>
      <div className={styles.cards}><IntegrationCard copy={copy} kind="slack" title={copy.slack_notifications} description={copy.be_informed_about_what_s}/><IntegrationCard copy={copy} kind="teams" title={copy.microsoft_teams_notifications} description={copy.be_informed_about_what_s_2}/></div>
    </section>
    <section aria-busy={loading||busy}><div className={styles.settingsHeader}><h3>{copy.settings}</h3><Button variant="link" disabled={loading||busy} onClick={refresh}>{common.refresh}</Button></div>
      {saved&&<p role="status">{copy.saved}</p>}
      {readError&&<p role="alert">{renderMessage(readError,snapshot)}</p>}
      {data?data.preferences.length===0?<p role="status">{copy.noPreferences}</p>:<div className={styles.tableWrap} tabIndex={0} role="region" aria-label={copy.settings}><table className={styles.table}>
        <colgroup><col style={{width:'50%'}}/><col style={{width:'25%'}}/><col style={{width:'25%'}}/></colgroup>
        {groups.map(([group,items],index)=><tbody key={group}><tr className={styles.group}><th scope="rowgroup">{groupFor(group)}</th><th scope="col">{index===0?copy.email:''}</th><th scope="col">{index===0?copy.in_app:''}</th></tr>
          {items.map(item=><tr key={item.topic}><th scope="row">{labelFor(item)}</th>{['email','inApp'].map(channel=><td key={channel}><Checkbox aria-label={labelFor(item)+' — '+(channel==='email'?copy.email:copy.in_app)} checked={item[channel]} disabled={busy||loading} onChange={e=>void update(item.topic,channel,e.target.checked)}/></td>)}</tr>)}</tbody>)}
      </table></div>:loading?<LoadingIndicator variant="skeleton" label={copy.loading_preferences}/>:<p role="status">{copy.could_not_load_preferences}</p>}
      {data&&!data.deliveryAvailable&&<p className={styles.note}>{copy.preferences_are_saved_to_your}</p>}
    </section>
    </div>
  </>;
}
