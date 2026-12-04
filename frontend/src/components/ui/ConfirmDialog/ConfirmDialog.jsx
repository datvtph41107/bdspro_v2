import React,{useId} from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../Button/index.js';
import { Dialog } from '../Dialog/index.js';
import styles from './ConfirmDialog.module.css';

// Native modality traps keyboard focus and restores the invoking control.
// The feature owns the target identity and performs the server mutation.
/** @param {{title: import('react').ReactNode, description?: import('react').ReactNode, action: import('react').ReactNode, busy?: boolean, cancel: () => void, confirm: () => void}} props */
export function ConfirmDialog({title,description,action,busy,cancel,confirm}){
  const common = useResources($ => $.common);
  const id=useId();
  return <Dialog className={styles.dialog} aria-labelledby={id} aria-describedby={description?id+'-description':undefined} onCancel={()=>{if(!busy)cancel()}}>
    <h3 id={id}>{title}</h3>
    {description&&<p id={id+'-description'}>{description}</p>}
    <div className={styles.actions}>
      <Button variant="secondary" data-dialog-initial-focus="" disabled={busy} onClick={cancel}>{common.cancel}</Button>
      <Button variant="destructive" disabled={busy} onClick={()=>{if(!busy)confirm()}}>{action}</Button>
    </div>
  </Dialog>;
}
