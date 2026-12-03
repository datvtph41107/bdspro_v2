import { useState } from 'react';
import { useResources } from '../core/i18n/index.js';

// One UI lifecycle for small controlled forms. Values and server mutations
// stay with their feature. Rules return issue keys, never translated strings.
export function useFormValidation(values, rules, serverErrors = {}) {
  const messages = useResources('auth', 'validation');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const issues = Object.fromEntries(Object.entries(rules).map(([name, rule]) => [name, rule(values[name], values)]));

  const valid = !Object.values(issues).some(Boolean);

  function touch(name) {
    setTouched(previous => previous[name] ? previous : { ...previous, [name]: true });
  }

  function validate() {
    setSubmitted(true);
    return valid;
  }

  function issue(name) {
    const server = serverErrors[name];
    return submitted || touched[name] || server ? issues[name] || server || null : null;
  }

  function reset() {
    setTouched({});
    setSubmitted(false);
  }
  function message(name) {
    const key = issue(name);
    return key ? messages[key] || '' : '';
  }

  // Presentation bindings only; native values, change handlers and submit
  // policy remain with the consumer.
  function field(name) {
    return { error: message(name), onBlur: () => touch(name) };
  }

  return { valid, touch, validate, issue, message, field, reset };
}
