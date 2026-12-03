import { useLocale, useDateFormatter, errorMessage, renderMessage } from '../../../core/i18n/index.js';
import React,{useEffect,useRef,useState} from 'react';
import { useScopedRead } from '../../../hooks/useScopedRead.js';
import { Button } from '../../../components/ui/Button/index.js';
import { isSessionInvalid } from '../../../core/http/error.js';
import { accountService } from '../../../services/accountService.js';

export default function AccountData({sessionId,userId,busy,perform,back,signInAgain,onInvalidSession}) {
  const snapshot=useLocale(),resources=snapshot.resources,common=resources.common,copy=resources.account.AccountData;
  const formatDate=useDateFormatter(snapshot.locale);
  const [downloadError,setDownloadError]=useState(null);
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  const history=useScopedRead({
    scopeKey:sessionId ? JSON.stringify([sessionId,userId]) : null,
    read:({signal})=>accountService.securityHistory(sessionId,{signal}),
    onInvalidSession,
  });
  const events=history.data?.events ?? null;
  const {loading,failure:readError}=history;
  function download(){
    void perform(async()=>{
      setDownloadError(null);
      try{
        const result=await accountService.exportAccountData(sessionId);
        if(!mounted.current)return;
        if(result.data.account.id!==userId)throw new Error('unexpected_response');
        const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
        const link=document.createElement('a');
        try{link.href=url;link.download='bdspro-account-data.json';document.body.appendChild(link);link.click()}
        finally{link.remove();URL.revokeObjectURL(url)}
      }catch(error){
        if(isSessionInvalid(error))throw error;
        if(mounted.current)setDownloadError(errorMessage(error.code||error.message,error.status));
      }
    });
  }
  return <div className="stack">
    <p>{copy.download_your_account_information_and}</p>
    <p>{copy.account_export_contains_your_iam}</p>
    <Button disabled={busy} onClick={download}>{busy?common.busy:copy.download_account_data}</Button>
    {downloadError&&<p role="alert" className="error">{renderMessage(downloadError,snapshot)}</p>}
    <small>{copy.export_requires_a_new_sign}</small>
    <Button variant="secondary" disabled={busy} onClick={signInAgain}>{common.signInAgain}</Button>
    <h3>{copy.recent_security_activity}</h3>
    {loading?<p role="status">{common.loading}</p>:readError?<p role="alert" className="error">{renderMessage(readError,snapshot)}</p>:events===null?<p>{copy.activity_not_loaded}</p>:events.length===0?<p>{copy.no_recorded_activity_in_the}</p>:events.map((event,i)=><div className="surface-row" key={i}><strong>{event.event.replaceAll('.',' ')}</strong><small>{formatDate(event.occurredAt)}</small></div>)}
    <small>{copy.recent_committed_security_changes_only}</small>
    <Button variant="secondary" disabled={busy||loading} onClick={history.refresh}>{copy.refresh_activity}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{common.close}</Button>
  </div>;
}
