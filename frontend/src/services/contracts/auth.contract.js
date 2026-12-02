/** Wire contracts derived from user.go, mfa_login.go and session_transport.go. */
/** @typedef {{username:string,email:string,password:string}} RegisterRequest */
/** @typedef {{identifier:string,password:string,staySignedIn:boolean,browserToken:string}} LoginRequest */
/** @typedef {{status:'mfa_required',loginProof:string,expiresIn:number}} MFAChallenge */
/** @typedef {{transport:'cookie',user:import('./account.contract.js').User,session:import('./session.contract.js').Session,expiresAt:string}} CookieLogin */
/** @typedef {CookieLogin|MFAChallenge} LoginResponse */
/** @typedef {{email:string,browserToken:string,code?:string}} RegistrationProof */
/** @typedef {{email:string,resetToken:string,password:string}} ResetPasswordRequest */
export {};
