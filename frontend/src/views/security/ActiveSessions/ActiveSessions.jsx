import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useState } from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession } from '~/redux/hooks.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { formatCopy, useLocale, useDateFormatter } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { SettingGroup, SettingRow } from '../../../components/ui/Settings/index.js';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/index.js';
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
  const { user } = useSession();
  const { revokeAction } = useSessionActions();
  const { busy } = useOperation();
  const read = useAccountRead({
    reader: async () => (await import('~/services/sessionService.js')).sessionService.sessions,
    enabled: Boolean(user),
  });
  const sessions = read.data?.sessions ?? null;
  const { loading, refresh } = read;
  function revoke(id) {
    if (read.isReady() && sessions?.some(item => item.id === id && !item.current)) return revokeAction('one', id, refresh, read.isReady);
  }
  function revokeOthers() {
    if (read.isReady() && sessions?.some(item => !item.current)) return revokeAction('others', null, refresh, read.isReady);
  }
  function revokeAll() {
    if (read.isReady() && sessions?.length) return revokeAction('all', null, refresh, read.isReady);
  }
  const {locale,resources}=useLocale(),copy=resources.security.ActiveSessions,common=resources.common;
  const [confirmation,setConfirmation]=useState(null);
  const activeConfirmation=confirmation?.snapshot===sessions?confirmation:null;
  const formatDate=useDateFormatter(locale);
  const date=value=>formatDate(value,'date')||common.unknown;
  const time=value=>formatDate(value)||common.unknown;
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <ReadFailure failure={read.failure}/>
    <div className={styles.sessions}>
    {loading?<LoadingIndicator variant="skeleton" label={common.loading}/>:sessions===null?<p role="status">{copy.session_list_not_loaded}</p>:
    <SettingGroup>{sessions.length===0?<p>{copy.no_active_sessions_returned}</p>:sessions.map(item=>
      <SettingRow key={item.id} title={deviceName(item.userAgent,copy)} description={item.current?copy.current:formatCopy(copy.lastAccessed,{date:date(item.lastSeenAt)})}
        action={!item.current&&<Button variant="secondary" disabled={busy} onClick={()=>setConfirmation({kind:'one',id:item.id,snapshot:sessions})}>{copy.revoke}</Button>}>
        <details className={styles.details}><summary>{copy.session_details}</summary>
          <small>{copy.sign_in}{item.authMethod} · {formatCopy(copy.sessionNumber,{id:item.id})}</small>
          <small>{copy.second_factor}{item.secondFactor||copy.notRecorded} · {formatCopy(copy.policy,{mode:item.mode})}</small>
          <small>{copy.expires}{time(item.expiresAt)} · {formatCopy(copy.idleExpires,{date:time(item.idleExpiresAt)})}</small>
        </details>
      </SettingRow>)}</SettingGroup>}
    <div className={styles.actions}>
      <Button variant="secondary" disabled={busy||!sessions?.some(item=>!item.current)} onClick={()=>setConfirmation({kind:'others',snapshot:sessions})}>{copy.revoke_all_other_sessions}</Button>
      <Button variant="secondary" disabled={busy||!sessions?.length} onClick={()=>setConfirmation({kind:'all',snapshot:sessions})}>{copy.sign_out_everywhere}</Button>
      <Button variant="link" disabled={busy||loading} onClick={refresh}>{copy.refresh}</Button>
    </div>
    <details className={styles.help}><summary>{copy.about_active_sessions}</summary><small>{copy.device_names_are_inferred_from}</small></details>
    {activeConfirmation&&<ConfirmDialog title={activeConfirmation.kind==='all'?copy.confirmSignOutAll:activeConfirmation.kind==='others'?copy.confirmRevokeOthers:copy.confirmRevokeSession} action={activeConfirmation.kind==='all'?copy.sign_out_everywhere:copy.revoke} busy={busy} cancel={()=>setConfirmation(null)} confirm={()=>{const {kind,id}=activeConfirmation;setConfirmation(null);if(kind==='all')revokeAll();else if(kind==='others')revokeOthers();else revoke(id)}}/>}
  </div>
  </>;
}
