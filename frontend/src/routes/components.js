import { lazy } from 'react';
import { pages } from './pages.js';

// One loader per feature. Preloading and rendering share the exact promise.
// A rejection remains visible to the error boundary; never replay an API operation.
function feature(importModule) {
  let promise;
  const load=()=>promise??=importModule();
  return Object.freeze({Component:lazy(load),load});
}

const features=Object.freeze({
  ActiveSessions:feature(()=>import('../views/security/ActiveSessions/index.js')),
  AuthorizedApps:feature(()=>import('../views/security/AuthorizedApps/index.js')),
  Notifications:feature(()=>import('../views/account/Notifications/index.js')),
  MFASettings:feature(()=>import('../views/security/MFASettings/index.js')),
  MFAEnrollment:feature(()=>import('../views/security/MFAEnrollment/index.js')),
  MFAManagement:feature(()=>import('../views/security/MFAManagement/index.js')),
  PersonalWorkspace:feature(()=>import('../views/workspaces/PersonalWorkspace/index.js')),
  TeamRoutes:feature(()=>import('../views/teams/TeamRoutes/index.js')),
  WorkspaceLayout:feature(()=>import('../layouts/WorkspaceLayout/index.js')),
  MFALogin:feature(()=>import('../views/auth/MFALogin/index.js')),
  SessionExpiredDialog:feature(()=>import('../views/security/components/SessionExpiredDialog/index.js')),
  AccountSettings:feature(()=>import('../views/account/AccountSettings/index.js')),
  SignUp:feature(()=>import('../views/auth/SignUp/index.js')),
  Profile:feature(()=>import('../views/account/Profile/index.js')),
  ChangePassword:feature(()=>import('../views/account/ChangePassword/index.js')),
  DeleteAccount:feature(()=>import('../views/account/DeleteAccount/index.js')),
  ChangeEmail:feature(()=>import('../views/account/ChangeEmail/index.js')),
  GoogleConnection:feature(()=>import('../views/security/GoogleConnection/index.js')),
  ForgotPassword:feature(()=>import('../views/auth/ForgotPassword/index.js')),
  ResetPassword:feature(()=>import('../views/auth/ResetPassword/index.js')),
  RegistrationCode:feature(()=>import('../views/auth/RegistrationCode/index.js')),
  StepUpFields:feature(()=>import('../views/security/components/StepUpFields/index.js')),
  TeamList:feature(()=>import('../views/teams/TeamList/index.js')),
  CreateTeam:feature(()=>import('../views/teams/CreateTeam/index.js')),
  TeamProfile:feature(()=>import('../views/teams/TeamProfile/index.js')),
  TeamMembers:feature(()=>import('../views/teams/TeamMembers/index.js')),
  TeamAccess:feature(()=>import('../views/teams/TeamAccess/index.js')),
  LeaveTeam:feature(()=>import('../views/teams/LeaveTeam/index.js')),
});
export const routeComponents=Object.freeze(Object.fromEntries(Object.entries(features).map(([name,value])=>[name,value.Component])));

// Called only for a committed navigation, not hover, guessed routes or all links.
// Start layout, route and its known auxiliary UI concurrently. No data is prefetched.
export function prepareRoute(page) {
  const meta=pages[page];
  if(!meta)return;
  const keys=[meta.view,meta.layout==='workspace'?'WorkspaceLayout':null,
    meta.feature==='teams'?'TeamRoutes':null,meta.stepUp?'StepUpFields':null];
  for(const key of new Set(keys.filter(Boolean))) {
    void features[key].load().catch(()=>{});
  }
}
