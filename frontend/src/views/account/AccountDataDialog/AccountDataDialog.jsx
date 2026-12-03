import { useResources } from '../../../core/i18n/index.js';
import React,{useEffect,useRef} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import AccountData from '../AccountData/index.js';
import styles from './AccountDataDialog.module.css';

export default function AccountDataDialog({sessionId,userId,busy,perform,close,signInAgain,onInvalidSession}){
  const copy=useResources('account', 'AccountDataDialog');
  const dialog=useRef(null);
  useEffect(()=>{const element=dialog.current;element.showModal();return()=>{if(element.open)element.close()}},[]);
  return <dialog ref={dialog} className={styles.exportDialog} aria-labelledby="export-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className={styles.dialogHeader}><h3 id="export-title">{copy.export_your_data}</h3><Button variant="ghost" size="icon" disabled={busy} aria-label={copy.close_export_dialog} onClick={close}>×</Button></div>
    <AccountData sessionId={sessionId} userId={userId} onInvalidSession={onInvalidSession} busy={busy} perform={perform} back={close} signInAgain={signInAgain}/>
  </dialog>;
}
