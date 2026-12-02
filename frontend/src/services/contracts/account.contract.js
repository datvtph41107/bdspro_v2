import { decode, isID, isString, isBoolean } from '../../core/http/contract.js';

/** @typedef {{id:string, email:string, displayName:string, username?:string, emailVerified:boolean, hasPassword:boolean}} User */
/** @typedef {{user:User, occupation:string, onboardingCompleted:boolean}} ProfileResponse */
/** @typedef {{displayName:string, username:string, occupation:string}} ProfileRequest */
/** @typedef {{password:{configured:boolean}, google:{connected:boolean, available:boolean}, canUnlinkGoogle:boolean}} SignInMethodsResponse */

export function decodeUser(data) {
  return decode(data, value => isID(value?.id) && isString(value.email) && isString(value.displayName) &&
    isBoolean(value.emailVerified) && isBoolean(value.hasPassword) &&
    (value.username === undefined || isString(value.username)));
}
export function decodeProfile(data) {
  decode(data, value => value?.user && isString(value.occupation) && isBoolean(value.onboardingCompleted));
  decodeUser(data.user);
  return data;
}
export function decodeSignInMethods(data) {
  return decode(data, value => isBoolean(value?.password?.configured) && isBoolean(value?.google?.connected) &&
    isBoolean(value.google.available) && isBoolean(value.canUnlinkGoogle));
}
export function decodeSecurityHistory(data) {
  return decode(data, value => Array.isArray(value?.events));
}
export function decodeAccountExport(data) {
  return decode(data, value => Boolean(value?.data?.account) && Array.isArray(value.recentSecurityEvents));
}
export function decodeDeletion(data) {
  return decode(data, value => value?.status === 'account_deleted' && value.signInRequired === true);
}
