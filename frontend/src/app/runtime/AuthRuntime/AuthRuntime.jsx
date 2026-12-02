import React from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { formatCopy } from '../../../core/i18n/format.js';
import { Button } from '../../../components/ui/Button/index.js';
import RuntimeBoundary from '../../../components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import PageFrame from '../../../layouts/PageFrame/index.js';
import { routeComponents } from '../../../routes/components.js';
import { localMailbox } from '../../../config/runtime.js';

const { AuthLayout, SignIn, SignUp, ContinueAccount, MFALogin, Profile,
  ForgotPassword, ResetPassword, RegistrationCode, ChangeEmail } = routeComponents;

// Authentication and transient proof screens own their render tree.
function AuthPage({ scope, copy }) {
  const {
    page, selectionKey, selection, user, profile, busy, failure, navigate, perform,
    startGoogle, setEmail, addAccount, openAccountChooser, verifyCandidates, now, seconds,
    saveProfile, backToAccount, available, newEmail, emailChangeAuthorization, emailChangeLink, changeEmail,
    email, staySignedIn, setStaySignedIn, signInWithPassword, fieldError, setFieldError, register,
    retrySelection, chooserWaiting, candidateUnavailable, candidatesPending, verifiedCandidates,
    continueSession, verifyFactor, setFailure, mfaLogin, registration, resendResetEmail,
    requestReset, resetPassword, resetValidation, setResetValidationAttempt,
  } = scope;
  if (page === 'login') return (
    <SignIn busy={busy} failure={failure} email={email} onEmailChange={e=>setEmail(e.target.value)}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} signInWithPassword={signInWithPassword}
              forgot={()=>navigate('forgot')} google={()=>perform(()=>startGoogle('login'))}/>
  );
  if (page === 'register') return (
    <SignUp busy={busy} fieldError={fieldError} email={email} onEmailChange={e=>{setEmail(e.target.value);if(fieldError==='email_already_exists')setFieldError('')}}
              clearUsernameError={()=>{if(fieldError!=='email_already_exists')setFieldError('')}}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} register={register} signIn={()=>navigate('login')} google={()=>perform(()=>startGoogle('login'))}/>
  );
  if (page === 'loading') return (
    <div className="stack"><p>{copy.checking_account_information}</p><Button variant="secondary" disabled={busy} onClick={retrySelection}>{copy.retry}</Button><Button variant="link" disabled={busy} onClick={openAccountChooser}>{copy.switch_account}</Button></div>
  );
  if (page === 'continue') return (
    chooserWaiting ? <div className="stack">
              {candidateUnavailable&&!candidatesPending?<><p role="alert">{copy.the_request_could_not_be}</p><Button disabled={busy} onClick={()=>perform(()=>verifyCandidates())}>{copy.retrySessionCheck}</Button></>:<p role="status">{copy.checkingSessions}</p>}
              <Button variant="link" disabled={busy} onClick={addAccount}>{copy.return_to_sign_in}</Button>
            </div> : <ContinueAccount available={verifiedCandidates} busy={busy} select={record=>perform(()=>continueSession(record))} addAccount={addAccount}/>
  );
  if (page === 'mfa-login') return (
    <MFALogin verifyFactor={verifyFactor} clearFailure={()=>setFailure('')} busy={busy} mfaLogin={mfaLogin} now={now} navigate={navigate}/>
  );
  if (page === 'register-link') return (
    <div className="stack"><p>{email}</p><Button type="button" disabled={busy} onClick={()=>registration.verifyLink(email)}>{copy.verify_email}</Button><small>{copy.if_you_opened_this_link}</small><Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
  );
  if (page === 'register-verified') return (
    <div className="stack"><p role="status">{copy.emailVerified}</p><Button type="button" disabled={busy} onClick={() => { navigate('login'); }}>{copy.continue_to_sign_in}</Button></div>
  );
  if (page === 'email-sent') return (
    <div className="stack"><p>{copy.a_password_reset_email_has}<strong>{email}</strong>{copy.resetIfAccountExists}</p>{localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit}</a>}<Button type="button" disabled={busy || seconds > 0} onClick={resendResetEmail}>{seconds ? formatCopy(copy.resendEmailCountdown,{seconds}) : copy.resendEmail}</Button><Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
  );
  if (page === 'change-email-sent-mailbox') return (
    <div className="stack">
      <p>{copy.we_sent_a_verification_link}<strong>{newEmail}</strong>{copy.it_expires_within_10_minutes}</p>
      <p>{copy.your_current_email_remains_unchanged}</p>
      <Button type="button" disabled={busy} onClick={openAccountChooser}>{copy.return_to_sign_in}</Button>
    </div>
  );
  if (page === 'reset-success' || page === 'password-changed' || page === 'email-changed' || page === 'google-linked' || page === 'google-unlinked') return (
    <div className="stack"><Button type="button" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
  );
  if (page === 'onboarding' && profile && selection) return (
    <Profile key={page+':'+selectionKey} page={page} profile={profile} busy={busy} saveProfile={saveProfile}/>
  );
  if (page === 'forgot') return (
    <ForgotPassword email={email} setEmail={setEmail} busy={busy} submit={requestReset} back={backToAccount}/>
  );
  if (page === 'reset-link') return (
    <ResetPassword validation={resetValidation} retry={()=>{setFailure('');setResetValidationAttempt(value=>value+1)}} busy={busy} resetPassword={resetPassword} back={backToAccount} forgot={()=>navigate('forgot')}/>
  );
  if (page === 'register-code') return (
    <RegistrationCode challenge={registration.challenge} now={now} code={registration.code} setCode={registration.setCode} busy={busy} seconds={seconds} submit={event=>{event.preventDefault();void perform(registration.submitCode)}} checkRegistration={registration.check} resend={registration.resend} startOver={()=>{setEmail(registration.challenge?.email || '');navigate('register')}}/>
  );
  if (['change-email-authorize','change-email-verify'].includes(page)) return (
    <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} emailChangeAuthorization={emailChangeAuthorization} emailChangeLink={emailChangeLink} available={available} busy={busy} changeEmail={changeEmail} back={backToAccount} stepUp={null} stepUpDisabled={false}/>
  );
  return (
    <div className="stack"><Button type="button" variant="secondary" disabled={busy} onClick={backToAccount}>{copy.return_to_bdspro}</Button></div>
  );
}

export default function AuthRuntime({ scope }) {
  const resources = useResources();
  const { page, displayPage, selectionKey, selection, notice, failure, connection,
    expired, busy, navigate, verifiedCandidates, openAccountChooser } = scope;
  const links = page === 'login' ? <>
    <Button variant="link" disabled={busy} onClick={() => navigate('register')}>{resources.auth.SignIn.create_account}</Button>
    {verifiedCandidates.length > 0 && <Button variant="link" disabled={busy} onClick={openAccountChooser}>{resources.auth.SignIn.backToAccounts}</Button>}
  </> : null;
  return <AuthLayout page={displayPage} blocked={Boolean(expired)}>
    <PageFrame after={links} page={displayPage} signedInWorkspace={false} notice={notice}
      failure={failure} connection={connection} selection={selection}>
      <RuntimeBoundary key={JSON.stringify([page, selectionKey])}>
        <AuthPage scope={scope} copy={resources.app.App}/>
      </RuntimeBoundary>
    </PageFrame>
  </AuthLayout>;
}
