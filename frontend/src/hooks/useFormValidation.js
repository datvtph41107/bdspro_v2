import { useState } from 'react';

// One UI lifecycle for small controlled forms. Values and server mutations
// stay with their feature. Rules return issue keys, never translated strings.
export function useFormValidation(values, rules, serverErrors = {}) {
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const issues = Object.fromEntries(Object.entries(rules).map(([name, rule]) => [name, rule(values[name], values)]));

  function touch(name) {
    setTouched(previous => previous[name] ? previous : { ...previous, [name]: true });
  }

  function validate() {
    setSubmitted(true);
    return !Object.values(issues).some(Boolean);
  }

  function issue(name) {
    const server = serverErrors[name];
    return submitted || touched[name] || server ? issues[name] || server || null : null;
  }

  function reset() {
    setTouched({});
    setSubmitted(false);
  }
  return { touch, validate, issue, reset };
}
