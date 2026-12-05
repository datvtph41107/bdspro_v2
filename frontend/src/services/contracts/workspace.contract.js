import { decode, isObject, isBoundedID, isString, isDate } from '../../core/http/contract.ts';

const isRole = value => ['owner', 'editor', 'viewer'].includes(value);
const isMemberRole = value => ['editor', 'viewer'].includes(value);
const uniqueIDs = (items, key) => new Set(items.map(item => item[key])).size === items.length;

function isWorkspace(value) {
  return isObject(value) && isBoundedID(value.id) && isString(value.name) &&
    ['personal', 'team'].includes(value.kind) &&
    isString(value.tagline) && isString(value.logoColor);
}

function isMember(value) {
  return isObject(value) && isBoundedID(value.userID) && isString(value.username) &&
    isString(value.displayName) && isRole(value.role);
}

function isInvitation(value) {
  return isObject(value) && isBoundedID(value.id) && isMemberRole(value.role) && isDate(value.expiresAt);
}

export function decodeWorkspaceList(data) {
  return decode(data, value => Array.isArray(value?.workspaces) &&
    value.workspaces.every(item => isWorkspace(item) && isRole(item.role)) &&
    uniqueIDs(value.workspaces, 'id') &&
    Array.isArray(value.invitations) &&
    value.invitations.every(item => isInvitation(item) && isBoundedID(item.workspaceID) && isString(item.name)) &&
    uniqueIDs(value.invitations, 'id'));
}

export function decodeWorkspace(data, id) {
  return decode(data, value => isWorkspace(value?.workspace) && isBoundedID(value.workspace.ownerID) &&
    (id === undefined || value.workspace.id === id) &&
    isRole(value.role) && Array.isArray(value.members) && value.members.every(isMember) &&
    uniqueIDs(value.members, 'userID') &&
    Array.isArray(value.invitations) &&
    value.invitations.every(item => isInvitation(item) && isString(item.username) && isString(item.displayName)) &&
    uniqueIDs(value.invitations, 'id') &&
    (value.workspace.kind !== 'team' || isDate(value.teamAccessExpiresAt)));
}

export function decodeCreatedWorkspace(data) {
  return decode(data, value => value?.status === 'workspace_created' && isBoundedID(value.id));
}

export function decodeWorkspaceAccess(data) {
  return decode(data,value=>value?.status==='workspace_access_active' &&
    (value.teamAccessExpiresAt===undefined || isDate(value.teamAccessExpiresAt)));
}
const workspaceChangeActions = new Set([
  'rename', 'update_team_profile', 'invite', 'revoke_invite',
  'change_role', 'remove_member', 'transfer', 'leave', 'leave_and_delete', 'delete',
  'revoke_team_sessions',
]);

export function decodeWorkspaceChange(data,action) {
  return decode(data,value=>workspaceChangeActions.has(action) &&
    value?.status===(action==='revoke_team_sessions'?'team_sessions_revoked':'workspace_updated'));
}
export function decodeInvitationResponse(data,action) {
  return decode(data,value=>['accept','decline'].includes(action) &&
    value?.status===(action==='accept'?'invitation_accepted':'invitation_declined'));
}
