import { decode, isID, isString } from '../../core/http/contract.js';

/** @typedef {{id:string,createdAt:string,mode:'short'|'remembered',authMethod:string,secondFactor:string,idleTimeoutSeconds:number,userAgent:string,current:boolean,authenticatedAt:string,lastSeenAt:string,idleExpiresAt:string,expiresAt:string}} Session */
/** @typedef {{status:'active',session:Session}} SessionResponse */
export function decodeSession(data) {
  return decode(data, value => value?.status === 'active' && isID(value.session?.id) &&
    isString(value.session.createdAt) && Number.isFinite(Date.parse(value.session.createdAt)) &&
    ['short','remembered'].includes(value.session.mode));
}
export function decodeSessions(data) {
  return decode(data, value => Array.isArray(value?.sessions));
}
