import React, { useLayoutEffect, useRef } from 'react';
import styles from './Dialog.module.css';

/**
 * Mounted dialogs are modal until unmounted. Escape defaults to blocked;
 * the caller decides whether to dismiss, including while a mutation runs.
 * @param {Omit<import('react').ComponentPropsWithoutRef<'dialog'>, 'open'> & {open?: never}} props
 */
export function Dialog({className='',onCancel,open: _open,...props}){
  const dialog=useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element.open) {
      element.showModal();
      // React autoFocus on a child can run while the dialog is still closed.
      // Select the intended enabled control after native modality is active.
      element.querySelector('[data-dialog-initial-focus]:not(:disabled)')?.focus();
    }
    return () => {
      if (element.open) element.close();
    };
  }, []);
  return <dialog {...props} ref={dialog}
    className={[styles.dialog,className].filter(Boolean).join(' ')}
    onCancel={event=>{event.preventDefault();onCancel?.(event)}}/>;
}
