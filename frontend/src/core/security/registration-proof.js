const REGISTRATION = 'bdspro.local.registration.';
function registrationKey(email) { return REGISTRATION + email.trim().toLowerCase(); }
export function pendingRegistration(email) {
  try {
    const v = JSON.parse(localStorage.getItem(registrationKey(email)) || 'null');
    if (v?.email === email && typeof v.browserToken === 'string' && Date.now() < v.until) return v;
  } catch {}
  return null;
}
export function savePendingRegistration(next) {
  try { localStorage.setItem(registrationKey(next.email),JSON.stringify(next)); } catch {}
}
