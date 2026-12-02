import { decode, isObject, isID, isString, isDate } from '../../core/http/contract.js';

const isRole = value => ['owner', 'editor', 'viewer'].includes(value);
const isMemberRole = value => ['editor', 'viewer'].includes(value);

function isWorkspace(value) {
  return isObject(value) && isID(value.id) && isString(value.name) &&
    ['personal', 'team'].includes(value.kind) &&
    isString(value.tagline) && isString(value.logoColor);
}

function isMember(value) {
  return isObject(value) && isID(value.userID) && isString(value.username) &&
    isString(value.displayName) && isRole(value.role);
}

function isInvitation(value) {
  return isObject(value) && isID(value.id) && isMemberRole(value.role) && isDate(value.expiresAt);
}

export function decodeWorkspaceList(data) {
  return decode(data, value => Array.isArray(value?.workspaces) &&
    value.workspaces.every(item => isWorkspace(item) && isRole(item.role)) &&
    Array.isArray(value.invitations) &&
    value.invitations.every(item => isInvitation(item) && isID(item.workspaceID) && isString(item.name)));
}

export function decodeWorkspace(data) {
  return decode(data, value => isWorkspace(value?.workspace) && isID(value.workspace.ownerID) &&
    isRole(value.role) && Array.isArray(value.members) && value.members.every(isMember) &&
    Array.isArray(value.invitations) &&
    value.invitations.every(item => isInvitation(item) && isString(item.username) && isString(item.displayName)) &&
    (value.workspace.kind !== 'team' || isDate(value.teamAccessExpiresAt)));
}

export function decodeCreatedWorkspace(data) {
  return decode(data, value => value?.status === 'workspace_created' && isID(value.id));
}

export function decodeWorkspaceAccess(data) {
  return decode(data,value=>value?.status==='workspace_access_active' &&
    (value.teamAccessExpiresAt===undefined || isDate(value.teamAccessExpiresAt)));
}
export function decodeWorkspaceChange(data,action) {
  return decode(data,value=>value?.status===(action==='revoke_team_sessions'?'team_sessions_revoked':'workspace_updated'));
}
export function decodeInvitationResponse(data,action) {
  return decode(data,value=>['accept','decline'].includes(action) &&
    value?.status===(action==='accept'?'invitation_accepted':'invitation_declined'));
}
