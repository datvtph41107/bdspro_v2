import React from 'react';
import { Button, Input } from '../../../components/ui/index.jsx';

export default function AccountEmailField({label, type='email', autoComplete='email', email, onChange, fieldError, signIn}) {
  return <label>{label}
    <Input name="email" required type={type} autoComplete={autoComplete} aria-invalid={fieldError === 'email_already_exists'} value={email} onChange={onChange} />
    {fieldError === 'email_already_exists' && <span className="field-error">There’s already an account with this email address. Use a different email or <Button type="button" variant="link" onClick={signIn}>Sign in</Button> with this address.</span>}
  </label>;
}
