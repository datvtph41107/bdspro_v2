import { identifierIssue } from './identity.js';

export function workspaceNameIssue(value) {
  const name=value.trim();
  if (!name) return 'nameRequired';
  if (Array.from(name).length>100) return 'nameLength';
  return /[\u0000-\u001f\u007f-\u009f]/.test(name) || !name.isWellFormed() ? 'nameInvalid' : null;
}
export function taglineIssue(value) {
  const tagline=value.trim();
  return Array.from(tagline).length>140 || tagline.includes('\u0000') || !tagline.isWellFormed() ? 'taglineInvalid' : null;
}
export const createTeamRules=Object.freeze({name:workspaceNameIssue});
export const teamProfileRules=Object.freeze({name:workspaceNameIssue,tagline:taglineIssue});
export const invitationRules=Object.freeze({identifier:identifierIssue});
export const teamConfirmationRules=Object.freeze({confirmation:(value,values)=>!value?'teamNameRequired':value!==values.teamName?'teamNameMismatch':null});
