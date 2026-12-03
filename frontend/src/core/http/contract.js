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
// Existing transport and route IDs allow at most 19 digits. This is a
// length check, not an assertion that the value fits signed int64.
export const isBoundedID = value => isID(value) && value.length <= 19;
export const isBoolean = value => typeof value === 'boolean';
export const isString = value => typeof value === 'string';
export const isDate = value => isString(value) && Number.isFinite(Date.parse(value));
