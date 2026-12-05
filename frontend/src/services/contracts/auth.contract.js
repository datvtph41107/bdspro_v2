import { decode, isDate, isString } from '../../core/http/contract.ts';
import { isSession } from '../../schemas/session.schema.ts';
import { decodeUser } from '../../schemas/account.schema.ts';

/** Wire contracts derived from user.go, mfa_login.go and session_transport.go. */
/** @typedef {{username:string,email:string,password:string}} RegisterRequest */
/** @typedef {{identifier:string,password:string,staySignedIn:boolean,browserToken:string}} LoginRequest */
/** @typedef {{status:'mfa_required',loginProof:string,expiresIn:number}} MFAChallenge */
/** @typedef {{transport:'cookie',user:import('../../schemas/account.schema.ts').User,session:import('../../schemas/session.schema.ts').Session,expiresAt:string}} CookieLogin */
/** @typedef {CookieLogin|MFAChallenge} LoginResponse */
/** @typedef {{email:string,browserToken:string,code?:string}} RegistrationProof */
/** @typedef {{email:string,resetToken:string,password:string}} ResetPasswordRequest */
// The verification deadline and the resend-window end come from the server.
export function decodeRegistrationTiming(data) {
  decode(data,value=>isString(value?.expiresAt)&&isString(value.resendUntil));
  const expiresAt = Date.parse(data.expiresAt);
  const until = Date.parse(data.resendUntil);
  if (!Number.isFinite(expiresAt) || !Number.isFinite(until) || expiresAt > until) {
    throw new Error('unexpected_response');
  }
  return { expiresAt, until };
}

export function decodeReauthentication(data) {
  return decode(data, value => value?.status==='reauthenticated' &&
    isString(value.reauthToken) && value.reauthToken.length>0 &&
    Number.isInteger(value.expiresIn) && value.expiresIn>0);
}
export function decodeRecoveryRequest(data) {
  return decode(data,value=>value?.status==='recovery_requested' && Number.isInteger(value.retryAfter) && value.retryAfter>=0);
}
export function decodeResetLink(data) {
  return decode(data, value => value?.status==='reset_link_valid');
}
export function decodePasswordReset(data) {
  return decode(data, value => value?.status==='password_reset');
}

// Primary MFA challenges are validated once by mfaLoginChallenge when the
// caller binds the server proof to its transient browser token.
export function decodePrimaryLogin(data) {
  return data?.status==='mfa_required' ? data : decodeCookieLogin(data);
}

export function decodeCookieLogin(data) {
  decode(data,value=>value?.transport==='cookie' && isSession(value.session) &&
    value.session.current && isDate(value.expiresAt) &&
    Date.parse(value.expiresAt)===Date.parse(value.session.expiresAt) &&
    !['accessToken','tokenType','loginProof'].some(key=>Object.hasOwn(value,key)));
  decodeUser(data.user);
  return data;
}

export function decodeGoogleStart(data) {
  decode(data,value=>isString(value?.authorizationUrl) && isString(value.browserToken) &&
    value.browserToken.length>0 && value.expiresIn==='600');
  let url;
  try{url=new URL(data.authorizationUrl)}catch{throw new Error('invalid_google_authorization_url')}
  if(url.origin!=='https://accounts.google.com'||url.pathname!=='/o/oauth2/v2/auth'||
    url.username||url.password||url.hash||url.searchParams.getAll('state').length!==1||!url.searchParams.get('state')){
    throw new Error('invalid_google_authorization_url');
  }
  return data;
}

export function decodeRegistrationStatus(data) {
  return decode(data,value=>['account_verified','verification_required','verification_expired'].includes(value?.status));
}

export function decodeVerifiedRegistration(data,email) {
  decodeUser(data);
  return decode(data,value=>value.email===email && value.emailVerified===true &&
    value.hasPassword===true && !['session','accessToken','tokenType'].some(key=>Object.hasOwn(value,key)));
}

export function decodeRegistrationDelivery(data,allowedStatuses) {
  decode(data,value=>allowedStatuses.includes(value?.status) &&
    Number.isInteger(value.retryAfter) && value.retryAfter>=0);
  return decodeRegistrationTiming(data);
}
