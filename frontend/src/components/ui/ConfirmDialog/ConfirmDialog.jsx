import React,{useEffect,useId,useRef} from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../Button/Button.jsx';
import styles from './ConfirmDialog.module.css';

// Native modality traps keyboard focus and restores the invoking control.
// The feature owns the target identity and performs the server mutation.
export function ConfirmDialog({title,description,action,busy,cancel,confirm}){
  const {common}=useResources();
  const dialog=useRef(null),id=useId();
  useEffect(()=>{
    const element=dialog.current;
    element.showModal();
    return()=>{if(element.open)element.close()};
  },[]);
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={id} aria-describedby={description?id+'-description':undefined} onCancel={event=>{event.preventDefault();if(!busy)cancel()}}>
    <h3 id={id}>{title}</h3>
    {description&&<p id={id+'-description'}>{description}</p>}
    <div className={styles.actions}>
      <Button variant="secondary" autoFocus disabled={busy} onClick={cancel}>{common.cancel}</Button>
      <Button variant="destructive" disabled={busy} onClick={()=>{if(!busy)confirm()}}>{action}</Button>
    </div>
  </dialog>;
}
