import styles from './GoogleSignInButton.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../../components/ui/Button/index.js';

export default function GoogleSignInButton({busy, onClick, children}) {
  const copy=useResources($ => $.auth.GoogleSignInButton);
  return <>
    <div className={styles.separator}>{copy.or}</div>
    <Button type="button" variant="outline" className={styles.button} disabled={busy} onClick={onClick} leftIcon={<svg className={styles.icon} viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5h6.7c3.9-3.6 6-8.8 6-14.8z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.6-4.7l-6.7-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.7v5.2C9.2 39.5 16.1 44 24 44z"/><path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.7a20 20 0 0 0 0 18z"/><path fill="#EA4335" d="M24 11.8c3 0 5.6 1 7.7 3l5.7-5.7A19.3 19.3 0 0 0 24 4C16.1 4 9.2 8.5 5.7 15l6.9 5.2c1.6-4.8 6.1-8.4 11.4-8.4z"/></svg>}>{children}</Button>
  </>;
}
