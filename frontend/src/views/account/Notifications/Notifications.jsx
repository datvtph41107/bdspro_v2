import { useLocale, translate, errorMessage, renderMessage } from '../../../core/i18n/index.js';
import { isSessionInvalid } from '../../../core/http/error.js';
import React,{useEffect,useState,useRef} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import { notificationService } from '../../../services/notificationService.js';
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
export default function Notifications({sessionId,busy,perform,onInvalidSession}){
  const snapshot=useLocale(), resources=snapshot.resources, common=resources.common, copy=resources.account.Notifications;
  const t=key=>translate(key,undefined,snapshot);
  const labelFor=item=>{const key='notification.topics.'+item.topic;const label=t(key);return label===key?item.label:label};
  const groupFor=group=>{const key='notification.groups.'+group;const label=t(key);return label===key?group:label};
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [readError,setReadError]=useState(null);
  const [saved,setSaved]=useState(false);
  const mounted=useRef(false);
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    mounted.current=true;
    const controller=new AbortController();
    setLoading(true);
    setReadError(null);
    setSaved(false);
    setData(null);
    notificationService.preferences(sessionId,{signal:controller.signal})
      .then(value=>{if(!controller.signal.aborted)setData(value)})
      .catch(error=>{
        if(controller.signal.aborted)return;
        setReadError(errorMessage(error.code||error.message,error.status));
        if(isSessionInvalid(error))onInvalidSession();
      })
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return()=>{mounted.current=false;controller.abort()};
  },[sessionId,reload]);

  function update(topic,channel,enabled){
    if(busy||loading||!data)return;
    return perform(async()=>{
      setSaved(false);
      try{
        const value=await notificationService.update({topic,channel,enabled},sessionId);
        if(mounted.current){setData(value);setSaved(true)}
      }catch(error){
        // A lost/malformed acknowledgement can follow a committed write.
        // Read the canonical snapshot; do not repeat the mutation.
        if(mounted.current&&!isSessionInvalid(error))setReload(value=>value+1);
        throw error;
      }
    });
  }
  const groups=data?Array.from(new Set(data.preferences.map(item=>item.group))):[];
  return <div className={styles.page}>
    <section><h3>{copy.notification_chat_integrations}</h3><p>{copy.apps_you_can_connect_bdspro}</p>
      <div className={styles.cards}><IntegrationCard copy={copy} kind="slack" title={copy.slack_notifications} description={copy.be_informed_about_what_s}/><IntegrationCard copy={copy} kind="teams" title={copy.microsoft_teams_notifications} description={copy.be_informed_about_what_s_2}/></div>
    </section>
    <section aria-busy={loading||busy}><div className={styles.settingsHeader}><h3>{copy.settings}</h3><Button variant="link" disabled={loading||busy} onClick={()=>setReload(value=>value+1)}>{common.refresh}</Button></div>
      {saved&&<p role="status">{copy.saved}</p>}
      {readError&&<p role="alert">{renderMessage(readError,snapshot)}</p>}
      {data?data.preferences.length===0?<p role="status">{copy.noPreferences}</p>:<div className={styles.tableWrap} tabIndex={0} role="region" aria-label={copy.settings}><table className={styles.table}>
        <colgroup><col style={{width:'50%'}}/><col style={{width:'25%'}}/><col style={{width:'25%'}}/></colgroup>
        {groups.map((group,index)=><tbody key={group}><tr className={styles.group}><th scope="rowgroup">{groupFor(group)}</th><th scope="col">{index===0?copy.email:''}</th><th scope="col">{index===0?copy.in_app:''}</th></tr>
          {data.preferences.filter(item=>item.group===group).map(item=><tr key={item.topic}><th scope="row">{labelFor(item)}</th>{['email','inApp'].map(channel=><td key={channel}><Input type="checkbox" aria-label={labelFor(item)+' — '+(channel==='email'?copy.email:copy.in_app)} checked={item[channel]} disabled={busy||loading} onChange={e=>void update(item.topic,channel,e.target.checked)}/></td>)}</tr>)}</tbody>)}
      </table></div>:<p role="status">{loading?copy.loading_preferences:copy.could_not_load_preferences}</p>}
      {data&&!data.deliveryAvailable&&<p className={styles.note}>{copy.preferences_are_saved_to_your}</p>}
    </section>
  </div>;
}
