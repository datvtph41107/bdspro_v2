import React from 'react';
import { Button } from '../../components/ui/index.jsx';
export default function ContinueAccount({available, remembered, busy, select, signIn, forget, addAccount}) {
  return <div className="stack">
              {available.map(record => <div className="remembered-row" key={record.id}>
                <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => select(record)}>{record.user.displayName || record.user.email}<small>{record.user.email}</small><small>Continue session #{record.id} — verified on selection</small></Button>
              </div>)}
              {remembered.filter(account => !available.some(record => record.user.email === account.email)).map(account => <div className="remembered-row" key={account.email}>
                <Button layout="multiline" variant="secondary" type="button" disabled={busy} onClick={() => signIn(account.email)}>{account.email}<small>{account.status === 'expired' ? 'Session expired' : account.status === 'signed_out' ? 'Signed out' : 'Sign in to continue'}</small></Button>
                <Button type="button" variant="link" disabled={busy} aria-label={'Forget ' + account.email} onClick={() => forget(account.email)}>Remove</Button>
              </div>)}
              <Button type="button" variant="secondary" disabled={busy} onClick={addAccount}>Sign in with a different account</Button>
            </div>;
}
