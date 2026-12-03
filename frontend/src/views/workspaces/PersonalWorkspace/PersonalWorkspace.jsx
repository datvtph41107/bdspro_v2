import { factorInput, normalizeFactorCode, isValidFactorCode } from '../../../core/security/mfa-factor.js';
import { useLocale, errorMessage, renderMessage } from '../../../core/i18n/index.js';
import { isSessionInvalid } from '../../../core/http/error.js';
import React, {useEffect,useRef,useState} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import { workspaceService } from '../../../services/workspaceService.js';
import { mfaService } from '../../../services/mfaService.js';
// API determines all access; role-based UI is only an affordance.
export default function PersonalWorkspace({sessionId,busy,perform,back,onInvalidSession}) {
  const snapshot=useLocale(),resources=snapshot.resources,common=resources.common,copy=resources.workspaces.Workspaces;
  const roles=resources.roles,kinds=resources.workspaceKind;
  const [list,setList]=useState(null);
  const [detail,setDetail]=useState(null);
  const [detailID,setDetailID]=useState(null);
  const [revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(true);
  const [readFailure,setReadFailure]=useState(null);
  const [name,setName]=useState('');
  const [rename,setRename]=useState('');
  const [security,setSecurity]=useState(null);
  const [deleting,setDeleting]=useState(false);
  const [securityFailure,setSecurityFailure]=useState(null);
  const [securityRevision,setSecurityRevision]=useState(0);
  const [password,setPassword]=useState('');
  const [factor,setFactor]=useState('totp');
  const [code,setCode]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const mounted=useRef(false);
  const invalid = useRef(onInvalidSession);
  invalid.current=onInvalidSession;
  const refresh=()=>setRevision(value=>value+1);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  useEffect(()=>{
    const controller=new AbortController();
    const signal=controller.signal;
    setLoading(true);setReadFailure(null);
    async function load(){
      try{
        if(detailID){
          const result=await workspaceService.workspace(detailID,sessionId,{signal});
          if(signal.aborted)return;
          if(result.workspace.kind!=='personal')throw new Error('invalid_workspace');
          setDetail(result);setRename(result.workspace.name);
        }else{
          const result=await workspaceService.workspaces(sessionId,{signal});
          if(!signal.aborted)setList(result.workspaces.filter(item=>item.kind==='personal'));
        }
      }catch(error){
        if(signal.aborted)return;
        setReadFailure(errorMessage(error.code||error.message,error.status));
        if(isSessionInvalid(error))invalid.current();
      }finally{if(!signal.aborted)setLoading(false)}
    }
    void load();
    return()=>controller.abort();
  },[sessionId,detailID,revision]);

  useEffect(()=>{
    if(!deleting)return;
    const controller=new AbortController();
    const signal=controller.signal;
    setSecurity(null);setSecurityFailure(null);
    mfaService.mfaStatus(sessionId,{signal}).then(result=>{
      if(!signal.aborted)setSecurity(result);
    }).catch(error=>{
      if(signal.aborted)return;
      setSecurityFailure(errorMessage(error.code||error.message,error.status));
      if(isSessionInvalid(error))invalid.current();
    });
    return()=>controller.abort();
  },[sessionId,deleting,securityRevision]);

  function open(id){
    setDetail(null);setDetailID(id);setLoading(true);setReadFailure(null);
  }
  function closeDetail(){
    setDetail(null);setDetailID(null);setLoading(true);setReadFailure(null);
  }
  function beginSensitive(){
    setPassword('');setCode('');setConfirmed(false);setFactor('totp');setSecurity(null);setSecurityFailure(null);
    setDeleting(true);
  }
  function cancelSensitive(){
    setDeleting(false);setPassword('');setCode('');setConfirmed(false);setSecurity(null);setSecurityFailure(null);
  }
  function submitSensitive(event) {
    event.preventDefault();
    if(busy||loading||!deleting||!confirmed||!security?.passwordConfigured||!password||(security.enabled&&!isValidFactorCode(factor,code)))return;
    const id=detail.workspace.id;
    void perform(async()=>{
      try {
        await workspaceService.changeWorkspace(id,{action:'delete',currentPassword:password,...(security.enabled?{factor,code}:{})},sessionId);
        if(!mounted.current)return;
        cancelSensitive();closeDetail();
      } finally {if(mounted.current){setPassword('');setCode('')}}
    });
  }
  function change(body) {
    const id=detail.workspace.id;
    void perform(async()=>{
      await workspaceService.changeWorkspace(id,body,sessionId);
      if(!mounted.current)return;
      refresh();
    });
  }
  if(deleting&&detail) return <form className="stack" aria-busy={busy} onSubmit={submitSensitive}>
    <h3>{copy.delete_workspace}</h3>
    <p>{copy.this_permanently_deletes_the_empty}</p>
    {!security?<><p role={securityFailure?'alert':'status'}>{securityFailure?renderMessage(securityFailure,snapshot):copy.account_security_status_unavailable_or}</p>{securityFailure&&<Button variant="secondary" disabled={busy} onClick={()=>setSecurityRevision(value=>value+1)}>{common.retry}</Button>}</>:!security.passwordConfigured?<p>{copy.set_a_bdspro_password_in}</p>:<>
      <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {security.enabled&&<>
        <label>{factor==='totp'?copy.authenticator_code:copy.recovery_code}<Input required type="text" autoComplete="one-time-code" {...factorInput(factor)}   disabled={busy} value={code} onChange={e=>setCode(normalizeFactorCode(factor, e.target.value))}/></label>
        <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button>
      </>}
      <label><Input type="checkbox" disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{copy.i_understand_the_consequences}</label>
    </>}
    <Button type="submit" variant="danger" disabled={busy||!security?.passwordConfigured||!confirmed||!password||(security.enabled&&(!isValidFactorCode(factor, code)))}>{copy.confirmDelete}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancelSensitive}>{common.cancel}</Button>
  </form>;
  if(loading||readFailure){
    return <div className="stack">
      <p role={readFailure?'alert':'status'}>{readFailure?renderMessage(readFailure,snapshot):copy.workspace_list_not_loaded}</p>
      {readFailure&&<Button variant="secondary" disabled={busy} onClick={refresh}>{common.retry}</Button>}
      <Button variant="link" disabled={busy} onClick={detailID?closeDetail:back}>{common.back}</Button>
    </div>;
  }
  if(detail) {
    const {workspace,role:access,members}=detail;
    const owner=access==='owner';
    const renameReady=!busy&&Boolean(rename.trim())&&rename.trim()!==workspace.name;
    return <div className="stack">
      <h3>{workspace.name}</h3><small>{kinds[workspace.kind]||workspace.kind} · {roles[access]||access}</small>
      {(owner||access==='editor')&&<form className="stack" onSubmit={e=>{e.preventDefault();if(renameReady)change({action:'rename',name:rename.trim()})}}>
        <label>{copy.workspace_name}<Input required maxLength={100} disabled={busy} value={rename} onChange={e=>setRename(e.target.value)}/></label>
        <Button type="submit" disabled={!renameReady}>{copy.save_workspace_name}</Button>
      </form>}
      <h3>{copy.members}</h3>
      {members.map(m=><div key={m.userID} className="surface-row">
        <strong>{m.displayName||m.username||roles.member}</strong><small>{m.username} · {roles[m.role]||m.role}</small>
      </div>)}
      {owner&&<Button variant="danger" disabled={busy||members.length!==1} onClick={beginSensitive}>{copy.delete_workspace}</Button>}
      <Button variant="secondary" disabled={busy} onClick={closeDetail}>{copy.back_to_workspaces}</Button>
    </div>;
  }
  return <div className="stack">
    <h3>{copy.your_workspaces}</h3>
    {list===null?<p>{copy.workspace_list_not_loaded}</p>:list.length===0?<p>{copy.no_workspaces_yet}</p>:list.map(w=><div className="surface-row" key={w.id}><Button variant="secondary" layout="multiline" disabled={busy} onClick={()=>open(w.id)}>{w.name}<small>{kinds[w.kind]||w.kind} · {roles[w.role]||w.role}</small></Button>
    </div>)}
    {list?.length===0&&<><h3>{copy.create_workspace}</h3>
    <form className="stack" aria-busy={busy} onSubmit={e=>{e.preventDefault();if(busy||!name.trim())return;void perform(async()=>{await workspaceService.createWorkspace({name:name.trim(),kind:'personal'},sessionId);if(mounted.current){setName('');refresh()}})}}>
      <label>{copy.workspace_name}<Input required maxLength={100} disabled={busy} value={name} onChange={e=>setName(e.target.value)}/></label>
      <Button type="submit" disabled={busy||!name.trim()}>{copy.create_workspace}</Button>
    </form></>}
    <Button variant="secondary" disabled={busy} onClick={refresh}>{common.refresh}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{copy.back_to_teams}</Button>
  </div>;
}
