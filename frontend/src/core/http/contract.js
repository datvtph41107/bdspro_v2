// A decoder asserts the wire contract, not the user's authorization.
// Never include response payloads or proofs in validation exceptions.
export function decode(value, predicate) {
  if (!predicate(value)) throw new Error('unexpected_response');
  return value;
}
export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
// Keep IDs as strings: numeric conversion can lose precision. A caller may
// impose its existing length limit without defining a second ID grammar.
export const isID = value => typeof value === 'string' && /^[1-9][0-9]*$/.test(value);
// Canonical positive signed int64 ID used by Go session/workspace selectors.
// String comparison preserves precision beyond Number.MAX_SAFE_INTEGER.
export const isBoundedID = value => isID(value) &&
  (value.length < 19 || (value.length === 19 && value <= '9223372036854775807'));
export const isBoolean = value => typeof value === 'boolean';
export const isString = value => typeof value === 'string';
export const isDate = value => isString(value) && Number.isFinite(Date.parse(value));
