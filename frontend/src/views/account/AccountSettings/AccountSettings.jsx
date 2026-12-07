import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate, routePublic } from '~/config/routes.config.ts';
import React, { lazy, useState } from 'react';
import { useSession } from '~/redux/hooks.ts';
import { useDispatch } from 'react-redux';
import { setEmail as setAuthenticationEmail, setNewEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.ts';

import { Form } from '../../../components/ui/Form/index.js';
import { useResources } from '../../../core/i18n/index.js';
import RuntimeBoundary from '../../../components/ui/RuntimeBoundary/index.js';
import { useScopedRead } from '../../../hooks/useScopedRead.ts';
import { workspaceService } from '../../../services/workspaceService.js';
import { useMFAStatus } from '../../../hooks/useMFAStatus.ts';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { SettingGroup, SettingRow } from '../../../components/ui/Settings/index.js';
import { mailboxEmailRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import styles from './AccountSettings.module.css';
import RegionalSettings from '../../../components/preferences/RegionalSettings/index.js';
import LanguageSetting from '../../../components/preferences/LanguageSetting/index.js';

const AccountDataDialog = lazy(() => import('../AccountDataDialog/index.js'));


// Keep this boundary: an authoritative email change resets the draft,
// export dialog and account reads even when the selected session ID is unchanged.
export default function AccountSettings() {
  const heading = usePageCopy();
  const { selectionKey, user } = useSession();

  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <AccountSettingsPanel key={JSON.stringify([selectionKey, user.email])}/>
  </>;
}

function AccountSettingsPanel() {
  const { navigate } = useNavigationActions();
  const { user } = useSession();
  const { addAccount } = useSessionActions();
  const { busy, perform } = useOperation();
  const { record, key: scopeKey, current: isRouteCurrent, onInvalidSession } = useAccountScope();
  const sessionId = record.id;
  const dispatch = useDispatch();

  function changeEmail(address) {
    navigate(user.hasPassword ? routePrivate.changeEmail.id : routePrivate.changeEmailMailbox.id);
    if (user.hasPassword) dispatch(setNewEmail(address));
  }

  function changePassword() {
    if (user.hasPassword) navigate(routePrivate.changePassword.id);
    else {
      navigate(routePublic.forgotPassword.id);
      dispatch(setAuthenticationEmail(user.email));
    }
  }

  function signInAgain() {
    const address = record.user.email;
    addAccount();
    dispatch(setAuthenticationEmail(address));
  }

  const common = useResources($ => $.common);
  const copy = useResources($ => $.account.AccountSettings);
  const [email,setEmail]=useState(user.email);
  const [exportOpen,setExportOpen]=useState(false);
  const {data:security,failure:securityError,refresh:retrySecurity}=useMFAStatus();
  const membership=useScopedRead({
    scopeKey,
    isCurrent: isRouteCurrent,
    read:({signal})=>workspaceService.workspaces(sessionId,{signal}),
    onInvalidSession,
  });
  const teams=membership.data?.workspaces.filter(workspace=>workspace.kind==='team') ?? null;
  const loadError=Boolean(membership.failure);
  const nextEmail=email.trim().toLowerCase();
  const form=useFormValidation({newEmail:email,currentEmail:user.email},user.hasPassword?mailboxEmailRules:{});
  const teamCount=teams?.length;
  const canDelete = !busy && !membership.loading && !membership.failure && teamCount === 0;
  function requestDeletion() {
    if (canDelete && membership.isReady()) navigate(routePrivate.deleteAccount.id);
  }
  const canEnroll=security?.enrollmentAvailable===true&&security.passwordConfigured;
  const securityDescription=securityError?copy.mfaStatusError
    :security===null?copy.mfaStatusLoading
    :security.enabled?copy.mfaEnabled
    :security.passwordConfigured===false?copy.mfaPasswordRequired
    :canEnroll?copy.mfaDescription
    :copy.mfaUnavailable;
  return <div className={styles.settings}>
    <Form noValidate className={styles.email} onSubmit={e=>{e.preventDefault();if(!busy&&(!user.hasPassword||form.validate()))changeEmail(nextEmail)}}>
      <InputField id="account-email" label={common.email} type="email" autoComplete="email" required readOnly={!user.hasPassword} disabled={busy} {...form.field('newEmail', e=>setEmail(e.target.value))} error={user.hasPassword&&nextEmail!==user.email?form.message('newEmail'):''}/>
      <Button type="submit" disabled={busy||(user.hasPassword&&nextEmail===user.email)}>{copy.updateEmailAction}</Button>
      {!user.hasPassword&&<small>{copy.mailboxVerificationHint}</small>}
    </Form>
    <SettingGroup>
      <LanguageSetting busy={busy}/>
      <RegionalSettings busy={busy}/>
      <SettingRow title={common.password} description={user.hasPassword?copy.passwordDescription:copy.passwordMissingDescription}
        action={<Button variant="secondary" disabled={busy} onClick={changePassword}>{user.hasPassword?copy.changePasswordAction:copy.setPasswordAction}</Button>}/>
      <SettingRow title={copy.mfaTitle} description={<span role="status">{securityDescription}{securityError&&<> <Button variant="link" disabled={busy} onClick={retrySecurity}>{common.retry}</Button></>}</span>}
        action={<Button variant="secondary" disabled={busy} onClick={() => navigate(routePrivate.mfaSettings.id)}>{security?.enabled?copy.manageMFAAction:canEnroll?copy.enableMFAAction:copy.viewMFAAction}</Button>}/>
      <SettingRow title={copy.exportTitle} description={copy.exportDescription}
        action={<Button variant="secondary" disabled={busy} onClick={()=>setExportOpen(true)}>{copy.exportAction}</Button>}/>
      <SettingRow title={copy.deleteTitle} description={copy.deleteDescription}
        action={<Button variant="secondary" disabled={!canDelete} onClick={requestDeletion}>{copy.deleteAction}</Button>}>
        {teamCount>0&&<div className={styles.info} role="status"><span aria-hidden="true">ⓘ</span>{copy.teamMembershipWarning}<Button variant="link" disabled={busy} onClick={() => navigate(routePrivate.workspaces.id)}>{copy.viewTeamsAction}</Button></div>}
        {teams===null&&!loadError&&<LoadingIndicator variant="inline" label={copy.teamMembershipLoading}/>}
        {loadError&&<div className={styles.info} role="status">{copy.teamMembershipError}<Button variant="link" disabled={busy} onClick={membership.refresh}>{common.retry}</Button></div>}
      </SettingRow>
    </SettingGroup>
    {exportOpen&&<RuntimeBoundary><AccountDataDialog sessionId={sessionId} userId={user.id} scopeKey={scopeKey} onInvalidSession={onInvalidSession} isRouteCurrent={isRouteCurrent} busy={busy} perform={perform} close={()=>setExportOpen(false)} signInAgain={()=>{setExportOpen(false);signInAgain()}}/></RuntimeBoundary>}
  </div>;
}
