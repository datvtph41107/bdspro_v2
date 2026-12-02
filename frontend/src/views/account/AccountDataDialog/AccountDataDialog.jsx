import { accountDataDialogCopy as copy } from '../../../content/account/AccountDataDialog.js';
import React,{useEffect,useRef} from 'react';
import { Button } from '../../../components/ui/index.jsx';
import AccountData from '../AccountData/index.js';
import styles from '../AccountSettings/AccountSettings.module.css';

export default function AccountDataDialog({sessionId,busy,perform,close,signInAgain}){
  const dialog=useRef(null);
  useEffect(()=>{const element=dialog.current;element.showModal();return()=>{if(element.open)element.close()}},[]);
  return <dialog ref={dialog} className={styles.exportDialog} aria-labelledby="export-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className={styles.dialogHeader}><h3 id="export-title">{copy.export_your_data}</h3><Button variant="ghost" size="icon" disabled={busy} aria-label={copy.close_export_dialog} onClick={close}>×</Button></div>
    <AccountData sessionId={sessionId} busy={busy} perform={perform} back={close} signInAgain={signInAgain}/>
  </dialog>;
}
