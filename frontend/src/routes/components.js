import { lazy } from 'react';
import { routeFeatureNames } from './pages.js';

// One loader per feature. Preloading and rendering share the exact promise.
// A rejection remains visible to the error boundary; never replay an API operation.
export function lazyFeature(importModule) {
  let promise;
  const load=()=>promise??=importModule();
  return Object.freeze({Component:lazy(load),load});
}

const features=Object.freeze({
  AuthRuntime:lazyFeature(()=>import('../app/runtime/AuthRuntime/index.js')),
  WorkspaceRuntime:lazyFeature(()=>import('../app/runtime/WorkspaceRuntime/index.js')),
  AuthLayout:lazyFeature(()=>import('../layouts/AuthLayout/index.js')),
  SignIn:lazyFeature(()=>import('../views/auth/SignIn/index.js')),
  ContinueAccount:lazyFeature(()=>import('../views/auth/ContinueAccount/index.js')),
  ActiveSessions:lazyFeature(()=>import('../views/security/ActiveSessions/index.js')),
  AuthorizedApps:lazyFeature(()=>import('../views/security/AuthorizedApps/index.js')),
  Notifications:lazyFeature(()=>import('../views/account/Notifications/index.js')),
  MFASettings:lazyFeature(()=>import('../views/security/MFASettings/index.js')),
  MFAEnrollment:lazyFeature(()=>import('../views/security/MFAEnrollment/index.js')),
  MFAManagement:lazyFeature(()=>import('../views/security/MFAManagement/index.js')),
  PersonalWorkspace:lazyFeature(()=>import('../views/workspaces/PersonalWorkspace/index.js')),
  TeamRoutes:lazyFeature(()=>import('../views/teams/TeamRoutes/index.js')),
  WorkspaceLayout:lazyFeature(()=>import('../layouts/WorkspaceLayout/index.js')),
  MFALogin:lazyFeature(()=>import('../views/auth/MFALogin/index.js')),
  SessionExpiredDialog:lazyFeature(()=>import('../views/security/components/SessionExpiredDialog/index.js')),
  AccountSettings:lazyFeature(()=>import('../views/account/AccountSettings/index.js')),
  SignUp:lazyFeature(()=>import('../views/auth/SignUp/index.js')),
  Profile:lazyFeature(()=>import('../views/account/Profile/index.js')),
  ChangePassword:lazyFeature(()=>import('../views/account/ChangePassword/index.js')),
  DeleteAccount:lazyFeature(()=>import('../views/account/DeleteAccount/index.js')),
  ChangeEmail:lazyFeature(()=>import('../views/account/ChangeEmail/index.js')),
  GoogleConnection:lazyFeature(()=>import('../views/security/GoogleConnection/index.js')),
  ForgotPassword:lazyFeature(()=>import('../views/auth/ForgotPassword/index.js')),
  ResetPassword:lazyFeature(()=>import('../views/auth/ResetPassword/index.js')),
  RegistrationCode:lazyFeature(()=>import('../views/auth/RegistrationCode/index.js')),
  StepUpFields:lazyFeature(()=>import('../views/security/components/StepUpFields/index.js')),
  TeamList:lazyFeature(()=>import('../views/teams/TeamList/index.js')),
  CreateTeam:lazyFeature(()=>import('../views/teams/CreateTeam/index.js')),
  TeamProfile:lazyFeature(()=>import('../views/teams/TeamProfile/index.js')),
  TeamMembers:lazyFeature(()=>import('../views/teams/TeamMembers/index.js')),
  TeamAccess:lazyFeature(()=>import('../views/teams/TeamAccess/index.js')),
  LeaveTeam:lazyFeature(()=>import('../views/teams/LeaveTeam/index.js')),
});
export const routeComponents=Object.freeze(Object.fromEntries(Object.entries(features).map(([name,value])=>[name,value.Component])));

// Called only for a committed navigation, not hover, guessed routes or all links.
// Start layout, route and its known auxiliary UI concurrently. No data is prefetched.
export function prepareRoute(page) {
  for(const key of routeFeatureNames(page)) {
    void features[key].load().catch(()=>{});
  }
}
