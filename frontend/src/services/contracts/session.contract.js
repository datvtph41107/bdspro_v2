import { decode, isObject, isBoundedID, isString, isBoolean, isDate } from '../../core/http/contract.ts';

/** @typedef {{id:string,createdAt:string,mode:'short'|'remembered',authMethod:string,secondFactor:string,idleTimeoutSeconds:number,userAgent:string,current:boolean,authenticatedAt:string,lastSeenAt:string,idleExpiresAt:string,expiresAt:string}} Session */
/** @typedef {{status:'active',session:Session}} SessionResponse */
export function isSession(value) {
  return isObject(value) && isBoundedID(value.id) &&
    ['short','remembered'].includes(value.mode) &&
    ['authMethod','secondFactor','userAgent'].every(key=>isString(value[key])) &&
    ['createdAt','authenticatedAt','lastSeenAt','idleExpiresAt','expiresAt'].every(key=>isDate(value[key])) &&
    Number.isInteger(value.idleTimeoutSeconds) && value.idleTimeoutSeconds > 0 &&
    isBoolean(value.current);
}

export function decodeSession(data) {
  return decode(data, value => value?.status === 'active' && isSession(value.session) && value.session.current);
}

export function decodeSessions(data, sessionId) {
  return decode(data, value => Array.isArray(value?.sessions) && value.sessions.every(isSession) &&
    new Set(value.sessions.map(item=>item.id)).size === value.sessions.length &&
    value.sessions.filter(item=>item.current).length <= 1 &&
    (sessionId === undefined || (value.sessions.some(item => item.current && item.id === sessionId) &&
      value.sessions.every(item => item.current === (item.id === sessionId)))));
}

export function decodeRevocation(data) {
  return decode(data,value=>value?.status==='sessions_revoked' && Number.isSafeInteger(value.count) && value.count>=0);
}
