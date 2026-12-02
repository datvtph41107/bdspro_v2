/** Wire contracts derived from user.go, mfa_login.go and session_transport.go. */
/** @typedef {{username:string,email:string,password:string}} RegisterRequest */
/** @typedef {{identifier:string,password:string,staySignedIn:boolean,browserToken:string}} LoginRequest */
/** @typedef {{status:'mfa_required',loginProof:string,expiresIn:number}} MFAChallenge */
/** @typedef {{transport:'cookie',user:import('./account.contract.js').User,session:import('./session.contract.js').Session,expiresAt:string}} CookieLogin */
/** @typedef {CookieLogin|MFAChallenge} LoginResponse */
/** @typedef {{email:string,browserToken:string,code?:string}} RegistrationProof */
/** @typedef {{email:string,resetToken:string,password:string}} ResetPasswordRequest */
// The verification deadline and the resend-window end come from the server.
export function decodeRegistrationTiming(data) {
  const expiresAt = Date.parse(data?.expiresAt);
  const until = Date.parse(data?.resendUntil);
  if (!Number.isFinite(expiresAt) || !Number.isFinite(until) || expiresAt > until) {
    throw new Error('unexpected_response');
  }
  return { expiresAt, until };
}
