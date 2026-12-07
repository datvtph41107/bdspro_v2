import { useState } from 'react';
import { useResources } from '../core/i18n/index.js';
import { emptyServerErrors } from '../core/validation/server-errors.js';

// One UI lifecycle for small controlled forms. Values and server mutations
// stay with their feature. Rules return issue keys, never translated strings.
export function useFormValidation(values, rules, serverErrors = emptyServerErrors, clearServerError) {
  const messages = useResources($ => $.auth.validation);
  const errors = useResources($ => $.errors);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  // Evaluate each rule exactly once, including cross-field rules.
  const issues = Object.create(null);
  let valid = true;
  for (const name of Object.keys(rules)) {
    const issue = rules[name](values[name], values);
    issues[name] = issue;
    if (issue) valid = false;
  }

  function touch(name) {
    setTouched(previous => previous[name] ? previous : { ...previous, [name]: true });
  }

  function validate(formElement = null) {
    setSubmitted(true);
    if (!valid && formElement?.elements) {
      // Focus the first editable invalid control in DOM order. Native names
      // already match rule keys; no selector escaping or per-view refs.
      for (const control of Array.from(formElement.elements)) {
        if (control.name && issues[control.name] && !control.disabled && !control.readOnly &&
            control.type !== 'hidden' && typeof control.focus === 'function') {
          control.focus();
          break;
        }
      }
    }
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
    return key ? messages[key] || (serverErrors[name] === key ? errors[key] : '') || '' : '';
  }

  // Bind the field to the values already owned by its feature. Native change
  // handlers stay explicit; no duplicate form state or event transformation.
  function field(name, onChange) {
    return {
      name,
      value: values[name],
      error: message(name),
      onBlur: () => touch(name),
      ...(onChange ? {
        onChange: clearServerError && Object.hasOwn(serverErrors, name)
          ? event => { onChange(event); clearServerError(name); }
          : onChange,
      } : {}),
    };
  }

  return { valid, touch, validate, issue, message, field, reset };
}
