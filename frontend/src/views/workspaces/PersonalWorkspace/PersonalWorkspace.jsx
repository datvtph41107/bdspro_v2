import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfaFactor.ts';
import { useLocale, renderMessage } from '../../../core/i18n/index.js';
import { useScopedRead } from '../../../hooks/useScopedRead.ts';
import { useWorkspaceList } from '~/hooks/useWorkspaceList.ts';
import { useAppDispatch } from '~/redux/hooks.ts';
import { workspaceApi } from '~/redux/api/workspace.api.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { isSessionInvalid, isMutationOutcomeUnknown, requestErrorCode } from '~/core/http/error.ts';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import FactorField, { FactorSwitch } from '../../../components/security/FactorField/index.js';
import { workspaceNameIssue } from '../../../core/validation/workspace.js';
import { currentPasswordIssue } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { workspaceService } from '../../../services/workspaceService.ts';
import { mfaService } from '../../../services/mfaService.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import React, {useRef,useState} from 'react';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.ts';

const staleWorkspaceErrors = new Set(['workspace_not_found','workspace_forbidden','workspace_changed','workspace_has_members']);

// API determines all access; role-based UI is only an affordance.
export default function PersonalWorkspace() {
  const heading=usePageCopy();
  const {navigate}=useNavigationActions();
  const scope=useAccountScope();
  const {busy,perform}=useOperation();
  const sessionId=scope.record.id,onInvalidSession=scope.onInvalidSession,isRouteCurrent=scope.current;
  const dispatch=useAppDispatch();
  const invalidateList=()=>dispatch(workspaceApi.util.invalidateTags([{type:'Workspaces',id:sessionId}]));
  const back=()=>navigate(routePrivate.workspaces.id);
  const snapshot=useLocale(),resources=snapshot.resources,common=resources.common,copy=resources.workspaces.PersonalWorkspace;
  const roles=resources.roles,kinds=resources.workspaceKind;
  const [detailID,setDetailID]=useState(null);
  const detailRef=useRef(null);
  const [name,setName]=useState('');
  const [renameDraft,setRenameDraft]=useState(null);
  const [deleting,setDeleting]=useState(false);
  const [password,setPassword]=useState('');
  const [factor,setFactor]=useState('totp');
  const [code,setCode]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const current=isRouteCurrent;
  const listRead=useWorkspaceList({...scope,current:()=>current()&&detailRef.current===null},!detailID);
  const detailRead=useScopedRead({
    scopeKey:scope.key&&detailID?JSON.stringify([scope.key,detailID]):null,
    isCurrent:()=>current()&&detailRef.current===detailID,
    read:async ({signal})=>{
      const result=await workspaceService.workspace(detailID,sessionId,{signal});
      if(result.workspace.kind!=='personal')throw new Error('invalid_workspace');
      return result;
    },
    onInvalidSession,
  });
  const workspaceRead=detailID?detailRead:listRead;
  const {loading,failure:readFailure,refresh}=workspaceRead;
  const detail=detailID?detailRead.data:null;
  const list=detailID?null:listRead.data?.workspaces.filter(item=>item.kind==='personal')??null;
  // A draft belongs to the exact server snapshot it edits. A reload supplies
  // a new baseline without a separate effect copying server data into state.
  const rename=renameDraft?.detail===detail?renameDraft.value:detail?.workspace.name??'';
  const securityRead=useScopedRead({
    scopeKey:deleting&&detailID&&scope.key?JSON.stringify([scope.key,detailID]):null,
    isCurrent:()=>current()&&detailRef.current===detailID,
    read:({signal})=>mfaService.mfaStatus(sessionId,{signal}),
    onInvalidSession,
  });
  const {data:security,failure:securityFailure}=securityRead;
  const createForm=useFormValidation({name},{name:workspaceNameIssue});
  const renameForm=useFormValidation({rename},{rename:workspaceNameIssue});
  const sensitiveForm=useFormValidation({password,code},security?.enabled?{password:currentPasswordIssue,code:value=>factorIssue(factor,value)}:{password:currentPasswordIssue});

  // Route identity alone is insufficient: commands belong to the ready
  // list/detail attempt, and destructive commands to its security read.
  const ready = () => detailRef.current===detailID&&workspaceRead.isReady();
  const sensitiveReady = () => ready() && securityRead.isReady();
  function run(isCurrent, action) {
    return perform(async () => {
      if (!isCurrent()) return staleOperation;
      try { return await action(); }
      catch (error) {
        if (current() || isSessionInvalid(error)) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent });
  }
  function open(id){
    if (!ready() || !list?.some(item => item.id === id)) return;
    renameForm.reset();
    detailRef.current=id;
    setRenameDraft(null);setDetailID(id);
  }
  function closeDetail(){
    if (!current() || detailRef.current!==detailID) return;
    detailRef.current=null;
    cancelSensitive();
    setRenameDraft(null);setDetailID(null);
  }
  function beginSensitive(){
    if (!ready() || detail?.role !== 'owner' || detail.members.length !== 1) return;
    sensitiveForm.reset();
    setPassword('');setCode('');setConfirmed(false);setFactor('totp');
    setDeleting(true);
  }
  function cancelSensitive(){
    setDeleting(false);setPassword('');setCode('');setConfirmed(false);
  }
  function retrySecurity(){
    setPassword('');setCode('');setConfirmed(false);
    sensitiveForm.reset();
    securityRead.refresh();
  }
  function submitSensitive(event) {
    event.preventDefault();
    if(busy||!deleting||!detail||!confirmed||!security?.passwordConfigured||!sensitiveReady()||!sensitiveForm.validate())return;
    const id=detail.workspace.id;
    return run(sensitiveReady, async()=>{
      let listChanged=false;
      try {
        await workspaceService.changeWorkspace(id,{action:'delete',currentPassword:password,...(security.enabled?{factor,code}:{})},sessionId);
        listChanged=true;
        if(!sensitiveReady())return staleOperation;
        closeDetail();
      } catch(error) {
        listChanged=isMutationOutcomeUnknown(error)||staleWorkspaceErrors.has(requestErrorCode(error));
        if(ready()&&listChanged){
          cancelSensitive();
          detailRead.refresh();
        }
        throw error;
      } finally {
        if(current()&&detailRef.current===detailID){
          setPassword('');setCode('');setConfirmed(false);sensitiveForm.reset();
        }
        if(listChanged)invalidateList();
        dispatch(workspaceApi.util.invalidateTags([{type:'MFAStatus',id:sessionId}]));
      }
    });
  }
  function change(body) {
    if (!detail || !ready()) return;
    const id=detail.workspace.id;
    return run(ready, async()=>{
      let listChanged=false;
      try{
        await workspaceService.changeWorkspace(id,body,sessionId);
        listChanged=true;
        if(!ready())return staleOperation;
        detailRead.refresh();
      }catch(error){
        listChanged=isMutationOutcomeUnknown(error)||staleWorkspaceErrors.has(requestErrorCode(error));
        if(ready()&&listChanged)detailRead.refresh();
        throw error;
      }finally{if(listChanged)invalidateList()}
    });
  }
  function create(event) {
    event.preventDefault();
    if (busy || !ready() || list?.length !== 0 || !createForm.validate()) return;
    return run(ready, async () => {
      let listChanged=false;
      try{
        await workspaceService.createWorkspace({name:name.trim(),kind:'personal'},sessionId);
        listChanged=true;
        if(!ready())return staleOperation;
        setName('');createForm.reset();
      }catch(error){
        listChanged=isMutationOutcomeUnknown(error)||requestErrorCode(error)==='personal_workspace_exists';
        throw error;
      }finally{if(listChanged)invalidateList()}
    });
  }
  function renderContent(){
  if(deleting&&detail) return <Form noValidate className="stack" aria-busy={busy} onSubmit={submitSensitive}>
    <h3>{copy.delete_workspace}</h3>
    <p>{copy.this_permanently_deletes_the_empty}</p>
    {!security?<><p role={securityFailure?'alert':'status'}>{securityFailure?renderMessage(securityFailure,snapshot):copy.account_security_status_unavailable_or}</p>{securityFailure&&<Button variant="secondary" disabled={busy} onClick={retrySecurity}>{common.retry}</Button>}</>:!security.passwordConfigured?<p>{copy.set_a_bdspro_password_in}</p>:<>
      <InputField label={common.currentPassword} required type="password" autoComplete="current-password" disabled={busy} {...sensitiveForm.field('password', e=>setPassword(e.target.value))}/>
      {security.enabled&&<>
        <FactorField factor={factor} disabled={busy} onChange={setCode} {...sensitiveForm.field('code')}/>
        <FactorSwitch factor={factor} disabled={busy} onChange={next=>{setFactor(next);setCode('');sensitiveForm.reset()}}/>
      </>}
      <label><Checkbox disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{copy.i_understand_the_consequences}</label>
    </>}
    <Button type="submit" variant="danger" disabled={busy||loading||!security?.passwordConfigured||!confirmed}>{copy.confirmDelete}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancelSensitive}>{common.cancel}</Button>
  </Form>;
  if(loading||readFailure){
    return <div className="stack">
      {loading?<LoadingIndicator variant="skeleton" label={common.loading}/>:<p role="alert">{renderMessage(readFailure,snapshot)}</p>}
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
        <InputField label={copy.workspace_name} required disabled={busy} {...renameForm.field('rename', e=>setRenameDraft({detail,value:e.target.value}))}/>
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
    <Form noValidate className="stack" aria-busy={busy} onSubmit={create}>
      <InputField label={copy.workspace_name} required disabled={busy} {...createForm.field('name', e=>setName(e.target.value))}/>
      <Button type="submit" disabled={busy}>{copy.create_workspace}</Button>
    </Form></>}
    <Button variant="secondary" disabled={busy} onClick={refresh}>{common.refresh}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{copy.back_to_teams}</Button>
  </div>;
  }
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    {renderContent()}
  </>;
}
