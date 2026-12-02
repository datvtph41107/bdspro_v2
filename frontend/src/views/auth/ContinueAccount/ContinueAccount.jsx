import styles from './ContinueAccount.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../components/ui/index.jsx';

export default function ContinueAccount({ available, remembered, busy, select, signIn, forget, addAccount }) {
  const copy = useResources().auth.ContinueAccount;
  const groups = new Map();
  for (const record of available) {
    const email = record.user.email;
    if (!groups.has(email)) groups.set(email, []);
    groups.get(email).push(record);
  }

  return <div className={styles.accounts}>
    {!available.length && !remembered.length && <p role="status">{copy.emptyAccounts}</p>}
    {Array.from(groups, ([email, records]) => <section className={styles.group} role="group" aria-label={email} key={email}>
      <p className={styles.email}>{email}</p>
      {records.map(record => {
        const name = record.user.displayName || email;
        return <div className={styles.rememberedRow} key={record.id}>
          <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => select(record)}>
            <span className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
              <span className={styles.details}>{name}<small>{copy.continue_session}{record.id}{copy.verified_on_selection}</small></span>
            </span>
          </Button>
        </div>;
      })}
    </section>)}
    {remembered.filter(account => !groups.has(account.email)).map(account => <section className={styles.group} role="group" aria-label={account.email} key={account.email}>
      <p className={styles.email}>{account.email}</p>
      <div className={styles.rememberedRow}>
        <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => signIn(account.email)}>
          <span className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">{Array.from(account.email)[0]?.toUpperCase()}</span>
            <span className={styles.details}>{account.email}<small>{account.status === 'expired' ? copy.session_expired : account.status === 'signed_out' ? copy.signed_out : copy.sign_in_to_continue}</small></span>
          </span>
        </Button>
        <Button type="button" variant="link" disabled={busy} aria-label={copy.remove + ' ' + account.email} onClick={() => forget(account.email)}>{copy.remove}</Button>
      </div>
    </section>)}
    <div className={styles.addAccount}>
      <Button type="button" variant="secondary" disabled={busy} onClick={addAccount}>{copy.sign_in_with_a_different}</Button>
    </div>
  </div>;
}
