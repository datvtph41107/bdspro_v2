import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { useLocale, useDateFormatter, requestErrorMessage, renderMessage } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { useQueryRead } from '~/hooks/useQueryRead.ts';
import { skipToken } from '@reduxjs/toolkit/query';
import { accountApi, useGetSecurityHistoryQuery } from '~/redux/api/account.api.ts';
import { useMountedRef } from '../../../hooks/useMountedRef.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { Button } from '../../../components/ui/Button/index.js';
import { isSessionInvalid } from '../../../core/http/error.ts';
import { accountService } from '../../../services/accountService.ts';
import { downloadBlob } from '../../../core/browser/download.js';

export default function AccountData({sessionId,userId,scopeKey,busy,perform,back,signInAgain,onInvalidSession,isRouteCurrent}) {
  const snapshot=useLocale(),resources=snapshot.resources,common=resources.common,copy=resources.account.AccountData;
  const formatDate=useDateFormatter(snapshot.locale);
  const [downloadError,setDownloadError]=useState(null);
  const mounted=useMountedRef();
  const current=()=>mounted.current&&isRouteCurrent();
  const args=sessionId&&userId&&scopeKey!=null
    ? {sessionId,scopeKey:JSON.stringify([scopeKey,userId])} : skipToken;
  const history=useGetSecurityHistoryQuery(args,{refetchOnMountOrArgChange:true});
  const {data,loading,failure:readError,refresh}=useQueryRead({
    args,query:history,
    select:accountApi.endpoints.getSecurityHistory.select(args),
    current,onInvalidSession,
  });
  const events=data?.events??null;
  function download(){
    return perform(async()=>{
      if(!current())return staleOperation;
      setDownloadError(null);
      try{
        const result=await accountService.exportAccountData(sessionId);
        if(!current())return staleOperation;
        if(result.data.account.id!==userId)throw new Error('unexpected_response');
        downloadBlob(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}),'bdspro-account-data.json');
      }catch(error){
        if(isSessionInvalid(error))throw error;
        if(!current())return staleOperation;
        setDownloadError(requestErrorMessage(error));
      }
    }, undefined, { isCurrent: current });
  }
  return <div className="stack">
    <p>{copy.download_your_account_information_and}</p>
    <p>{copy.account_export_contains_your_iam}</p>
    <Button disabled={busy} onClick={download}>{busy?common.busy:copy.download_account_data}</Button>
    {downloadError&&<p role="alert" className="error">{renderMessage(downloadError,snapshot)}</p>}
    <small>{copy.export_requires_a_new_sign}</small>
    <Button variant="secondary" disabled={busy} onClick={signInAgain}>{common.signInAgain}</Button>
    <h3>{copy.recent_security_activity}</h3>
    {loading?<LoadingIndicator variant="skeleton" label={common.loading}/>:readError?<p role="alert" className="error">{renderMessage(readError,snapshot)}</p>:events===null?<p>{copy.activity_not_loaded}</p>:events.length===0?<p>{copy.no_recorded_activity_in_the}</p>:events.map((event,i)=><div className="surface-row" key={i}><strong>{event.event.replaceAll('.',' ')}</strong><small>{formatDate(event.occurredAt)}</small></div>)}
    <small>{copy.recent_committed_security_changes_only}</small>
    <Button variant="secondary" disabled={busy||loading} onClick={refresh}>{copy.refresh_activity}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{common.close}</Button>
  </div>;
}
