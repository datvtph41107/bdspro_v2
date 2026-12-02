import styles from './ContinueAccount.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../components/ui/index.jsx';
export default function ContinueAccount({available, remembered, busy, select, signIn, forget, addAccount}) {
  const copy=useResources().auth.ContinueAccount;
  return <div className="stack">
              {available.map(record => <div className={styles.rememberedRow} key={record.id}>
                <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => select(record)}>{record.user.displayName || record.user.email}<small>{record.user.email}</small><small>{copy.continue_session}{record.id}{copy.verified_on_selection}</small></Button>
              </div>)}
              {remembered.filter(account => !available.some(record => record.user.email === account.email)).map(account => <div className={styles.rememberedRow} key={account.email}>
                <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => signIn(account.email)}>{account.email}<small>{account.status === 'expired' ? copy.session_expired : account.status === 'signed_out' ? copy.signed_out : copy.sign_in_to_continue}</small></Button>
                <Button type="button" variant="link" disabled={busy} aria-label={'Forget ' + account.email} onClick={() => forget(account.email)}>{copy.remove}</Button>
              </div>)}
              <Button type="button" variant="secondary" disabled={busy} onClick={addAccount}>{copy.sign_in_with_a_different}</Button>
            </div>;
}
