import { useResources,useDateFormatter } from '../../../core/i18n/index.js';
import React,{useEffect,useRef,useState} from 'react';
import {Button} from '../../../components/ui/index.jsx';
import { accountService } from '../../../services/accountService.js';
export default function AccountData({sessionId,busy,perform,back,signInAgain}) {
  const resources=useResources(),common=resources.common,copy=resources.account.AccountData;
  const formatDate=useDateFormatter();
  const [events,setEvents]=useState(null);
  const mounted=useRef(false);
  async function load(){
    const result=await accountService.securityHistory(sessionId);
    if(mounted.current)setEvents(result.events);
  }
  useEffect(()=>{mounted.current=true;void perform(load);return()=>{mounted.current=false}},[sessionId]);
  function download(){
    void perform(async()=>{
      const result=await accountService.exportAccountData(sessionId);
      if(!mounted.current)return;
      const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
      const link=document.createElement('a');
      try{link.href=url;link.download='bdspro-account-data.json';document.body.appendChild(link);link.click()}
      finally{link.remove();URL.revokeObjectURL(url)}
    });
  }
  return <div className="stack">
    <p>{copy.download_your_account_information_and}</p>
    <p>{copy.account_export_contains_your_iam}</p>
    <Button disabled={busy} onClick={download}>{copy.download_account_data}</Button>
    <small>{copy.export_requires_a_new_sign}</small>
    <Button variant="secondary" disabled={busy} onClick={signInAgain}>{common.signInAgain}</Button>
    <h3>{copy.recent_security_activity}</h3>
    {events===null?<p>{copy.activity_not_loaded}</p>:events.length===0?<p>{copy.no_recorded_activity_in_the}</p>:events.map((event,i)=><div className="surface-row" key={i}><strong>{event.event.replaceAll('.',' ')}</strong><small>{formatDate(event.occurredAt)}</small></div>)}
    <small>{copy.recent_committed_security_changes_only}</small>
    <Button variant="secondary" disabled={busy} onClick={()=>perform(load)}>{copy.refresh_activity}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{common.close}</Button>
  </div>;
}
