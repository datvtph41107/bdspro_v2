import { decode, isID, isString, isBoolean } from '../../core/http/contract.js';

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
export function decodePublicProfile(data){
  return decode(data,value=>value&&['username','displayName','bio','website','twitterUsername','githubUsername'].every(key=>isString(value[key])));
}
export function decodeProfile(data) {
  decode(data, value => value?.user && isString(value.occupation) && isBoolean(value.onboardingCompleted) && (value.details===undefined||isProfileDetails(value.details)));
  decodeUser(data.user);
  return {...data,details:data.details??emptyProfileDetails()};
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
