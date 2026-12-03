import React, { useState } from 'react';
import { InputField } from '../../ui/Input/index.js';
import { useResources } from '../../../core/i18n/index.js';
import { factorInput, factorIssue, normalizeFactorCode } from '../../../core/security/mfa-factor.js';

// Controlled format feedback only; server verification and proof consumption
// remain with the flow. A factor switch remounts this field's touched state.
function Field({ factor, value, onChange, error, onBlur, ...props }) {
  const [touched, setTouched] = useState(false);
  const copy = useResources('auth', 'validation');
  const feedback = error ?? (touched ? copy[factorIssue(factor, value)] || '' : '');
  return <InputField {...props} {...factorInput(factor)} type="text" required autoComplete="one-time-code"
    value={value} error={feedback} onBlur={event=>{setTouched(true);onBlur?.(event);}}
    onChange={event=>onChange(normalizeFactorCode(factor,event.target.value))}/>;
}
export default function FactorField(props) {
  return <Field key={props.factor} {...props}/>;
}
