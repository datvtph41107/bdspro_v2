// Strict named interpolation. Render results as React text, never as HTML.
export function formatCopy(template, values) {
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error('missing_copy_parameter:'+key);
    return String(values[key]);
  });
}
