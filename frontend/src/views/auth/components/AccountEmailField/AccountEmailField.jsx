import React from 'react';
import { InputField } from '../../../../components/ui/Input/index.js';

export default function AccountEmailField({ label, type='email', autoComplete='email', email, busy=false, ...props }) {
  return <InputField {...props} name="email" required label={label} type={type}
    autoComplete={autoComplete} value={email} disabled={busy}/>;
}
