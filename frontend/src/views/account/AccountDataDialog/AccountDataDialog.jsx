import { useResources } from '../../../core/i18n/index.js';
import React,{useId} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Dialog } from '../../../components/ui/Dialog/index.js';
import AccountData from '../AccountData/index.js';
import styles from './AccountDataDialog.module.css';

export default function AccountDataDialog({sessionId,userId,scopeKey,busy,perform,close,signInAgain,onInvalidSession,isRouteCurrent}){
  const copy=useResources($ => $.account.AccountDataDialog);
  const titleId=useId();
  return <Dialog className={styles.exportDialog} aria-labelledby={titleId} onCancel={()=>{if(!busy)close()}}>
    <div className={styles.dialogHeader}><h3 id={titleId}>{copy.export_your_data}</h3><Button variant="ghost" size="icon" disabled={busy} aria-label={copy.close_export_dialog} onClick={close}>×</Button></div>
    <AccountData sessionId={sessionId} userId={userId} scopeKey={scopeKey} onInvalidSession={onInvalidSession} isRouteCurrent={isRouteCurrent} busy={busy} perform={perform} back={close} signInAgain={signInAgain}/>
  </Dialog>;
}
