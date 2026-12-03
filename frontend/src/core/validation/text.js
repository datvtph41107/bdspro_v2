// Shared measurement units, not shared domain limits.
const encoder = new TextEncoder();
export const utf8Length = value => encoder.encode(value).length;
export const codePointLength = value => Array.from(value).length;
