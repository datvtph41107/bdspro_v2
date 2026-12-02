// Mirror validPassword in user.go for immediate feedback only.
// Password policy, blocklist and authentication remain server authoritative.
export function newPasswordIssue(value) {
  if (typeof value !== 'string' || !value.isWellFormed()) return 'invalidUnicode';
  if (Array.from(value).length < 15) return 'tooShort';
  if (new TextEncoder().encode(value).length > 256) return 'tooLong';
  return null;
}
