import { decode, isID, isString, isBoolean, isObject, isDate } from '../../core/http/contract.js';
import { isSession } from './session.contract.js';

/** @typedef {{id:string, email:string, displayName:string, username?:string, emailVerified:boolean, hasPassword:boolean}} User */
/** @typedef {{user:User, occupation:string, onboardingCompleted:boolean, details:ProfileDetails}} ProfileResponse */
/** @typedef {{displayName:string, username:string, occupation:string, details?:ProfileDetails}} ProfileRequest */
/** @typedef {{password:{configured:boolean}, google:{connected:boolean, available:boolean}, canUnlinkGoogle:boolean}} SignInMethodsResponse */

export function decodeUser(data) {
  return decode(data, value => isID(value?.id) && isString(value.email) && isString(value.displayName) &&
    isBoolean(value.emailVerified) && isBoolean(value.hasPassword) &&
    (value.username === undefined || isString(value.username)));
}
/** @typedef {{isPublic:boolean,bio:string,website:string,twitterUsername:string,githubUsername:string}} ProfileDetails */
export const emptyProfileDetails = () => ({isPublic:false,bio:'',website:'',twitterUsername:'',githubUsername:''});
function isProfileDetails(value){
  return value && isBoolean(value.isPublic) && ['bio','website','twitterUsername','githubUsername'].every(key=>isString(value[key]));
}
export function decodeProfile(data) {
  decode(data, value => value?.user && isString(value.occupation) && isBoolean(value.onboardingCompleted) && (value.details===undefined||isProfileDetails(value.details)));
  decodeUser(data.user);
  return {...data,details:data.details??emptyProfileDetails()};
}
// Restore needs server-confirmed session identity as well as profile fields.
export function decodeRestoreProfile(data) {
  const profile=decodeProfile(data);
  decode(profile,value=>isSession(value.session)&&value.session.current);
  return profile;
}
export function decodeSignInMethods(data) {
  return decode(data, value => isBoolean(value?.password?.configured) && isBoolean(value?.google?.connected) &&
    isBoolean(value.google.available) && isBoolean(value.canUnlinkGoogle));
}
function isSecurityHistory(events) {
  return Array.isArray(events) && events.every(event=>isObject(event) &&
    isString(event.event) && event.event.length>0 && isDate(event.occurredAt));
}
export function decodeSecurityHistory(data) {
  return decode(data, value => isSecurityHistory(value?.events));
}
export function decodeAccountExport(data) {
  return decode(data, value => isObject(value?.data?.account) && isID(value.data.account.id) &&
    isString(value.data.account.email) && isDate(value.data.exportedAt) &&
    isSecurityHistory(value.recentSecurityEvents));
}

// profile.go returns an acknowledgement; canonical profile data is read
// separately after commit. email_change_reauth.go returns the mailbox TTL.
export function decodeProfileSaved(data) {
  return decode(data, value => value?.status === 'profile_saved');
}
export function decodeEmailChangeReauth(data) {
  return decode(data, value => value?.status === 'current_email_verification_required' &&
    Number.isInteger(value.expiresIn) && value.expiresIn >= 0);
}

export function decodeEmailChangeRequest(data) {
  return decode(data, value => value?.status==='email_change_verification_required' &&
    isString(value.newEmail) && value.newEmail.length>0 &&
    Number.isInteger(value.expiresIn) && value.expiresIn>=0 &&
    Number.isInteger(value.retryAfter) && value.retryAfter>=0);
}
export function decodeEmailChangeVerification(data) {
  return decode(data, value => value?.status==='email_changed' && value.signInRequired===true &&
    isString(value.email) && value.email.length>0);
}
export function decodeSignInRequired(data,status) {
  return decode(data, value => value?.status===status && value.signInRequired===true &&
    !['session','user','accessToken','tokenType'].some(key=>Object.hasOwn(value,key)));
}
export function decodeDeletion(data) {
  return decode(data, value => value?.status === 'account_deleted' && value.signInRequired === true);
}
