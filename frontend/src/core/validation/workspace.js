import { identifierIssue } from './identity.js';
import { codePointLength } from './text.js';

export const TAGLINE_MAX_LENGTH = 140;
export const taglineLength = value => codePointLength(value.trim());

export function workspaceNameIssue(value) {
  const name=value.trim();
  if (!name) return 'nameRequired';
  if (codePointLength(name)>100) return 'nameLength';
  return /[\u0000-\u001f\u007f-\u009f]/.test(name) || !name.isWellFormed() ? 'nameInvalid' : null;
}
export function taglineIssue(value) {
  const tagline=value.trim();
  return taglineLength(value)>TAGLINE_MAX_LENGTH || tagline.includes('\u0000') || !tagline.isWellFormed() ? 'taglineInvalid' : null;
}
export const createTeamRules=Object.freeze({name:workspaceNameIssue});
export const teamProfileRules=Object.freeze({name:workspaceNameIssue,tagline:taglineIssue});
export const invitationRules=Object.freeze({identifier:identifierIssue});
export const teamConfirmationRules=Object.freeze({confirmation:(value,values)=>!value?'teamNameRequired':value!==values.teamName?'teamNameMismatch':null});
