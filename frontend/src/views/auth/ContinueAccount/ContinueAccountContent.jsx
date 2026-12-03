import styles from './ContinueAccount.module.css';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { sessionKey } from '../../../core/session/session-store.js';

export default function ContinueAccount({ available, busy, select, addAccount }) {
  const copy = useResources('auth', 'ContinueAccount');
  const groups = new Map();
  for (const record of available) {
    const email = record.user.email;
    if (!groups.has(email)) groups.set(email, []);
    groups.get(email).push(record);
  }

  return <div className={styles.accounts}>
    {Array.from(groups, ([email, records]) => <section className={styles.group} role="group" aria-label={email} key={email}>
      <p className={styles.email}>{email}</p>
      {records.map(record => {
        const name = record.user.displayName || email;
        return <div className={styles.rememberedRow} key={sessionKey(record)}>
          <Button layout="multiline" variant="secondary" disabled={busy} onClick={() => select(record)}>
            <span className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
              <span className={styles.details}>{name}<small>{copy.activeSession}</small></span>
            </span>
          </Button>
        </div>;
      })}
    </section>)}
    <div className={styles.addAccount}>
      <Button variant="outline" disabled={busy} onClick={addAccount}>{copy.sign_in_with_a_different}</Button>
    </div>
  </div>;
}
