import React from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { formatCopy } from '../../../core/i18n/format.js';
import { Button } from '../../../components/ui/Button/index.js';
import RuntimeBoundary from '../../../components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import PageFrame from '../../../layouts/PageFrame/index.js';
import { routeComponents } from '../../../routes/components.js';
import { pages } from '../../../routes/pages.js';
import { sameRecord, publishSessionChange } from '../../../core/session/session-store.js';
import { writeTeamSelection } from '../../../core/session/team-selection.js';

const { WorkspaceLayout, AuthorizedApps, MFASettings, MFAEnrollment, MFAManagement,
  Notifications, TeamRoutes, PersonalWorkspace, ActiveSessions, AccountSettings,
  Profile, ChangePassword, DeleteAccount, ChangeEmail, GoogleConnection, StepUpFields } = routeComponents;

// Protected presentation is mounted only with a validated profile and selection.
function WorkspacePage({ scope, copy }) {
  const { page, selectionKey, selection, user, profile, busy, failure, notice, connection, expired, navigate, perform, startGoogle, setEmail, addAccount, openAccountChooser, verifyCandidates, now, seconds, saveProfile, backToAccount, available, newEmail, emailChangeAuthorization, emailChangeLink, changeEmail,
    teamId, accountRead, methods, mfaStatus, afterMFADisabled, selectedRef, checkSelected, navigateWorkspace, currentTeam, setCurrentTeam, setRouteTeam, pageRef, teamIdRef, activeSessions, revokeAction, choose, clearProof, setNewEmail, changePassword, deleteAccount, session, changeGoogleConnection, routeTeam, logout, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled } = scope;
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp}
    mfaFactor={stepUpFactor} mfaCode={stepUpCode} setMFAFactor={setStepUpFactor}
    setMFACode={setStepUpCode} busy={busy} failed={stepUpFailed} retry={retryStepUp}/> : null;
  if (page === 'authorized-apps') return (
    <AuthorizedApps methods={methods} busy={busy} loading={accountRead.loading} refresh={accountRead.refresh}
              link={() => perform(() => startGoogle('link'))} unlink={() => navigate('unlink-google')}
              password={configured => { if (configured) navigate('change-password'); else { navigate('forgot'); setEmail(user?.email || selection?.user.email || ''); } }}
              />
  );
  if (page === 'mfa-settings') return (
    <MFASettings status={mfaStatus} busy={busy} loading={accountRead.loading} refresh={accountRead.refresh}
              enroll={() => { if (mfaStatus?.enrollmentAvailable === true && !mfaStatus.enabled && selection) navigate('mfa-enrollment'); }}
              regenerate={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-regenerate'); }}
              disable={() => { if (mfaStatus?.managementAvailable === true && selection) navigate('mfa-disable'); }}
              back={() => { navigate('account'); }} />
  );
  if (page === 'mfa-enrollment' && selection) return (
    <MFAEnrollment key={selectionKey} sessionId={selection.id} email={user?.email || selection.user.email}
              busy={busy} now={now} perform={perform}
              activated={() => { publishSessionChange(); void verifyCandidates(); }}
              back={() => { navigate('mfa-settings'); }} />
  );
  if (['mfa-regenerate','mfa-disable'].includes(page) && selection) return (
    <MFAManagement key={selectionKey+':'+page} sessionId={selection.id} action={page === 'mfa-disable' ? 'disable' : 'regenerate'}
              email={user?.email || selection.user.email} busy={busy} perform={perform}
              regenerated={() => { publishSessionChange(); void verifyCandidates(); }}
              disabled={() => afterMFADisabled(selection)}
              back={() => { navigate('mfa-settings'); }} />
  );
  if (page === 'notifications' && selection && user) return (
    <Notifications key={selectionKey} sessionId={selection.id} busy={busy} perform={perform}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}/>
  );
  if (pages[page]?.feature==='teams' && selection && user) return (
    <TeamRoutes key={JSON.stringify([selectionKey,page,teamId])} page={page} teamId={teamId} sessionId={selection.id} busy={busy} perform={perform} navigate={navigateWorkspace}
              currentTeam={currentTeam} setCurrentTeam={team=>{if(!sameRecord(selectedRef.current,selection))return;setCurrentTeam(team);writeTeamSelection(selection.id,team?.id)}}
              setRouteTeam={team=>{if(sameRecord(selectedRef.current,selection)&&pageRef.current===page&&teamIdRef.current===teamId)setRouteTeam(team)}}
              onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}
              signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}}/>
  );
  if (page === 'personal-workspace' && selection) return (
    <PersonalWorkspace key={selectionKey} sessionId={selection.id} busy={busy} perform={perform} back={()=>navigate('workspaces')}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
  );
  if (page === 'sessions') return (
    <ActiveSessions key={selectionKey} sessions={activeSessions} busy={busy} loading={accountRead.loading} refresh={accountRead.refresh}
              revoke={id => revokeAction('one',id)} revokeOthers={() => revokeAction('others')} revokeAll={() => revokeAction('all')}
              />
  );
  if (page === 'change-email-mailbox-sent') return (
    <div className="stack"><p>{copy.open_the_security_link_in}</p><Button type="button" variant="link" disabled={busy} onClick={() => navigate('account')}>{copy.return_to_account}</Button></div>
  );
  if (page === 'change-email-sent') return (
    <div className="stack"><p>{copy.we_sent_a_verification_link}<strong>{newEmail}</strong>{copy.it_expires_within_10_minutes}</p><p>{copy.your_current_email_remains_unchanged}</p><Button type="button" disabled={busy || seconds>0} onClick={() => { const address = newEmail; if (!selectedRef.current) { choose(null, 'continue'); clearProof(); } else { navigate(user?.hasPassword ? 'change-email' : 'change-email-mailbox'); setNewEmail(address); } }}>{seconds>0 ? formatCopy(copy.requestLinkCountdown,{seconds}) : copy.requestNewLink}</Button><Button type="button" variant="link" disabled={busy} onClick={() => selectedRef.current ? navigate('account') : choose(null, 'continue')}>{copy.return_to_account}</Button></div>
  );
  if (page === 'account' && user && selection) return (
    <AccountSettings key={selectionKey+':'+user.email} user={user} sessionId={selection.id} busy={busy}
              changeEmail={address=>{navigate(user.hasPassword?'change-email':'change-email-mailbox');if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate('change-password');else{navigate('forgot');setEmail(user.email)}}}
              securitySettings={()=>{navigate('mfa-settings')}}
              perform={perform} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} deleteAccount={()=>navigate('delete-account')} viewTeams={()=>navigate('workspaces')}
              onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
  );
  if (page === 'profile' && profile && selection) return (
    <Profile key={page+':'+selectionKey} page={page} profile={profile} busy={busy} saveProfile={saveProfile}/>
  );
  if (page === 'change-password') return (
    <ChangePassword key={selectionKey} user={user} busy={busy}
               changePassword={changePassword} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
  if (page === 'delete-account') return (
    <DeleteAccount key={selectionKey} user={user} busy={busy}
               deleteAccount={deleteAccount} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               workspaces={()=>navigate('workspaces')} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
  if (['change-email','change-email-mailbox'].includes(page)) return (
    <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} emailChangeAuthorization={emailChangeAuthorization} emailChangeLink={emailChangeLink} available={available} busy={busy} changeEmail={changeEmail} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
  if (['google-link','unlink-google'].includes(page)) return (
    <GoogleConnection key={page+':'+selectionKey} page={page} user={user} selection={selection} busy={busy} session={session} changeConnection={changeGoogleConnection} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
  return (
    <div className="stack"><Button type="button" variant="secondary" disabled={busy} onClick={backToAccount}>{copy.return_to_bdspro}</Button></div>
  );
}

export default function WorkspaceRuntime({ scope }) {
  const copy = useResources().app.App;
  const { page, teamId, selectionKey, selection, user, notice, failure, connection, expired,
    busy, accountRead, routeTeam, currentTeam, navigateWorkspace, logout, openAccountChooser, addAccount } = scope;
  return <WorkspaceLayout page={page} teamId={teamId} routeTeam={routeTeam?.id === teamId ? routeTeam : null}
    currentTeam={currentTeam} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigateWorkspace}
    logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>
    <PageFrame page={page} signedInWorkspace notice={notice} failure={failure || accountRead.failure}
      connection={connection} selection={selection}>
      <RuntimeBoundary key={JSON.stringify([page, teamId, selectionKey])}>
        <WorkspacePage scope={scope} copy={copy}/>
      </RuntimeBoundary>
    </PageFrame>
  </WorkspaceLayout>;
}
