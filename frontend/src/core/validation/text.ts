// Shared measurement units, not shared domain limits.
const encoder = new TextEncoder();
export const utf8Length = (value: string) => encoder.encode(value).length;
export const codePointLength = (value: string) => Array.from(value).length;
