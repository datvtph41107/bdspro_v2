import React from 'react';
import { InputField } from '../../ui/Input/index.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { factorInput, factorIssue, normalizeFactorCode } from '../../../core/security/mfa-factor.js';

function Field({ factor, value, onChange, ...props }) {
  return <InputField {...props} {...factorInput(factor)} type="text" required autoComplete="one-time-code"
    value={value} onChange={event=>onChange(normalizeFactorCode(factor,event.target.value))}/>;
}

// Controlled feedback belongs to the form; standalone feedback uses the
// same validation lifecycle and resets when the factor changes.
function LocalFeedback({ factor, value, onBlur, error, ...props }) {
  const form = useFormValidation({value},{value:current=>factorIssue(factor,current)});
  return <Field {...props} factor={factor} value={value} error={form.message('value')}
    onBlur={event=>{form.touch('value');onBlur?.(event)}}/>;
}
export default function FactorField(props) {
  return props.error == null
    ? <LocalFeedback key={props.factor} {...props}/>
    : <Field key={props.factor} {...props}/>;
}
