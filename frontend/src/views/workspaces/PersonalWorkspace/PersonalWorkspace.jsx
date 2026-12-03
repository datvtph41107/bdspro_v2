import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfa-factor.js';
import { useLocale, requestErrorMessage, renderMessage } from '../../../core/i18n/index.js';
import { isSessionInvalid } from '../../../core/http/error.js';
import React, {useEffect,useRef,useState} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { workspaceNameIssue } from '../../../core/validation/workspace.js';
import { currentPasswordIssue } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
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
  const createForm=useFormValidation({name},{name:workspaceNameIssue});
  const renameForm=useFormValidation({rename},{rename:workspaceNameIssue});
  const sensitiveForm=useFormValidation({password,code},security?.enabled?{password:currentPasswordIssue,code:value=>factorIssue(factor,value)}:{password:currentPasswordIssue});
  const validation=resources.auth.validation;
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
        setReadFailure(requestErrorMessage(error));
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
      setSecurityFailure(requestErrorMessage(error));
      if(isSessionInvalid(error))invalid.current();
    });
    return()=>controller.abort();
  },[sessionId,deleting,securityRevision]);

  function open(id){
    renameForm.reset();
    setDetail(null);setDetailID(id);setLoading(true);setReadFailure(null);
  }
  function closeDetail(){
    setDetail(null);setDetailID(null);setLoading(true);setReadFailure(null);
  }
  function beginSensitive(){
    sensitiveForm.reset();
    setPassword('');setCode('');setConfirmed(false);setFactor('totp');setSecurity(null);setSecurityFailure(null);
    setDeleting(true);
  }
  function cancelSensitive(){
    setDeleting(false);setPassword('');setCode('');setConfirmed(false);setSecurity(null);setSecurityFailure(null);
  }
  function submitSensitive(event) {
    event.preventDefault();
    if(busy||loading||!deleting||!confirmed||!security?.passwordConfigured||!sensitiveForm.validate())return;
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
  if(deleting&&detail) return <Form noValidate className="stack" aria-busy={busy} onSubmit={submitSensitive}>
    <h3>{copy.delete_workspace}</h3>
    <p>{copy.this_permanently_deletes_the_empty}</p>
    {!security?<><p role={securityFailure?'alert':'status'}>{securityFailure?renderMessage(securityFailure,snapshot):copy.account_security_status_unavailable_or}</p>{securityFailure&&<Button variant="secondary" disabled={busy} onClick={()=>setSecurityRevision(value=>value+1)}>{common.retry}</Button>}</>:!security.passwordConfigured?<p>{copy.set_a_bdspro_password_in}</p>:<>
      <InputField label={copy.current_password} name="password" required type="password" autoComplete="current-password" disabled={busy} value={password} onChange={e=>setPassword(e.target.value)} error={validation[sensitiveForm.issue('password')]||''} onBlur={()=>sensitiveForm.touch('password')}/>
      {security.enabled&&<>
        <FactorField factor={factor} label={factor==='totp'?copy.authenticator_code:copy.recovery_code} name="code" disabled={busy} value={code} onChange={setCode} error={validation[sensitiveForm.issue('code')]||''} onBlur={()=>sensitiveForm.touch('code')}/>
        <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button>
      </>}
      <label><Checkbox disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{copy.i_understand_the_consequences}</label>
    </>}
    <Button type="submit" variant="danger" disabled={busy||loading||!security?.passwordConfigured||!confirmed}>{copy.confirmDelete}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancelSensitive}>{common.cancel}</Button>
  </Form>;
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
    const renameReady=!busy&&rename.trim()!==workspace.name;
    return <div className="stack">
      <h3>{workspace.name}</h3><small>{kinds[workspace.kind]||workspace.kind} · {roles[access]||access}</small>
      {(owner||access==='editor')&&<Form noValidate className="stack" onSubmit={e=>{e.preventDefault();if(renameReady&&renameForm.validate())change({action:'rename',name:rename.trim()})}}>
        <InputField label={copy.workspace_name} name="rename" required disabled={busy} value={rename} onChange={e=>setRename(e.target.value)} error={validation[renameForm.issue('rename')]||''} onBlur={()=>renameForm.touch('rename')}/>
        <Button type="submit" disabled={!renameReady}>{copy.save_workspace_name}</Button>
      </Form>}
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
    <Form noValidate className="stack" aria-busy={busy} onSubmit={e=>{e.preventDefault();if(busy||!createForm.validate())return;void perform(async()=>{await workspaceService.createWorkspace({name:name.trim(),kind:'personal'},sessionId);if(mounted.current){setName('');createForm.reset();refresh()}})}}>
      <InputField label={copy.workspace_name} name="name" required disabled={busy} value={name} onChange={e=>setName(e.target.value)} error={validation[createForm.issue('name')]||''} onBlur={()=>createForm.touch('name')}/>
      <Button type="submit" disabled={busy}>{copy.create_workspace}</Button>
    </Form></>}
    <Button variant="secondary" disabled={busy} onClick={refresh}>{common.refresh}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{copy.back_to_teams}</Button>
  </div>;
}
