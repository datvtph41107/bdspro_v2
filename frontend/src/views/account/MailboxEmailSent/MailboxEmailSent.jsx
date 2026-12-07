import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import React, { useEffect, useRef } from 'react';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function MailboxEmailSent({ address }) {
  const content = useRef(null);
  useEffect(() => { content.current?.focus({ preventScroll: true }); }, []);
  const { openAccountChooser } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const copy = useResources($ => $.account.EmailVerification);
  const appCopy = useResources($ => $.app.App);
  return (
    <div ref={content} tabIndex={-1}>
      <PageHeading title={copy.verificationSentTitle} subtitle={copy.verificationSentSubtitle} resourceKey="account.EmailVerification"/>
      <PageFeedback/>
      <div className="stack">
      <p>{copy.we_sent_a_verification_link}<strong>{address}</strong>{copy.it_expires_within_10_minutes}</p>
      <p>{copy.your_current_email_remains_unchanged}</p>
      <Button type="button" disabled={busy} onClick={openAccountChooser}>{appCopy.return_to_sign_in}</Button>
    </div>
    </div>
  );
}
