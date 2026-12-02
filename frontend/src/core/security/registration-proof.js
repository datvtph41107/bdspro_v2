const REGISTRATION = 'bdspro.local.registration.';
function registrationKey(email) { return REGISTRATION + email.trim().toLowerCase(); }

function proofMetadata(value,email) {
  if(!value || typeof email!=='string' || !email || value.email!==email || typeof value.browserToken!=='string' || !value.browserToken ||
    !Number.isFinite(value.expiresAt) || !Number.isFinite(value.until) ||
    value.expiresAt>value.until || Date.now()>=value.until)return null;
  return {email:value.email,browserToken:value.browserToken,expiresAt:value.expiresAt,until:value.until};
}
export function pendingRegistration(email) {
  try {
    const address=email.trim().toLowerCase();
    return proofMetadata(JSON.parse(localStorage.getItem(registrationKey(address)) || 'null'),address);
  } catch {return null}
}
export function savePendingRegistration(next) {
  const value=proofMetadata(next,next?.email);
  if(!value)return;
  try {localStorage.setItem(registrationKey(value.email),JSON.stringify(value))} catch {}
}
