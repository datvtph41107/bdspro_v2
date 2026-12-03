import React, { useEffect, useRef } from 'react';
import styles from './Dialog.module.css';

/**
 * Mounted dialogs are modal until unmounted. Escape defaults to blocked;
 * the caller decides whether to dismiss, including while a mutation runs.
 * @param {Omit<import('react').ComponentPropsWithoutRef<'dialog'>, 'open'> & {open?: never}} props
 */
export function Dialog({className='',onCancel,open: _open,...props}){
  const dialog=useRef(null);
  useEffect(()=>{
    const element=dialog.current;
    if(!element.open)element.showModal();
    return()=>{if(element.open)element.close()};
  },[]);
  return <dialog {...props} ref={dialog}
    className={[styles.dialog,className].filter(Boolean).join(' ')}
    onCancel={event=>{event.preventDefault();onCancel?.(event)}}/>;
}
