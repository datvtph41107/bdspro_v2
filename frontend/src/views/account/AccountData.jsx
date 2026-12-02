import React,{useEffect,useRef,useState} from 'react';
import {Button} from '../../components/ui/index.jsx';
import { accountService } from '../../services/accountService.js';
export default function AccountData({sessionId,busy,perform,back,signInAgain}) {
  const [events,setEvents]=useState(null);
  const mounted=useRef(false);
  async function load(){
    const result=await accountService.securityHistory(sessionId);
    if(!Array.isArray(result?.events))throw new Error('unexpected_response');
    if(mounted.current)setEvents(result.events);
  }
  useEffect(()=>{mounted.current=true;void perform(load);return()=>{mounted.current=false}},[sessionId]);
  function download(){
    void perform(async()=>{
      const result=await accountService.exportAccountData(sessionId);
      if(!mounted.current)return;
      if(!result?.data?.account||!Array.isArray(result.recentSecurityEvents))throw new Error('unexpected_response');
      const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
      const link=document.createElement('a');
      try{link.href=url;link.download='bdspro-account-data.json';document.body.appendChild(link);link.click()}
      finally{link.remove();URL.revokeObjectURL(url)}
    });
  }
  return <div className="stack">
    <p>Manage your profile, sign-in methods, sessions and account data in Account Settings.</p>
    <p>Account export contains your IAM profile, sign-in methods, session metadata, workspace roles and up to 100 recent security events. It does not include credentials or other members' private information. The file contains personal information; store it securely.</p>
    <Button disabled={busy} onClick={download}>Download account data</Button>
    <small>Export requires a new sign-in within five minutes, including MFA when enabled.</small>
    <Button variant="secondary" disabled={busy} onClick={signInAgain}>Sign in again</Button>
    <h3>Recent security activity</h3>
    {events===null?<p>Activity not loaded.</p>:events.length===0?<p>No recorded activity in the last 30 days.</p>:events.map((event,i)=><div className="workspace-row" key={i}><strong>{event.event.replaceAll('.',' ')}</strong><small>{new Date(event.occurredAt).toLocaleString()}</small></div>)}
    <small>Recent committed security changes only. Failed attempts and request errors are recorded separately by the server. Historical activity before this feature was enabled is not reconstructed.</small>
    <Button variant="secondary" disabled={busy} onClick={()=>perform(load)}>Refresh activity</Button>
    <Button variant="link" disabled={busy} onClick={back}>Back to account</Button>
  </div>;
}
