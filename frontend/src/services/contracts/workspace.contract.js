import { decode, isID, isString } from '../../core/http/contract.js';

/** @typedef {{id:string,name:string,kind:'personal'|'team',role:string}} Workspace */
export function decodeWorkspaceList(data) {
  return decode(data, value => Array.isArray(value?.workspaces) && Array.isArray(value?.invitations));
}
export function decodeWorkspace(data) {
  return decode(data, value => isID(value?.workspace?.id) && isString(value.workspace.name));
}

export function decodeCreatedWorkspace(data){
  return decode(data,value=>value?.status==='workspace_created'&&isID(value.id));
}
