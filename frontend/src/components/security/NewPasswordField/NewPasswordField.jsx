import React, { useId, useState } from 'react';
import { formatCopy, useResources } from '../../../core/i18n/index.js';
import { MIN_PASSWORD_CHARACTERS, MAX_PASSWORD_BYTES } from '../../../core/security/password.ts';
import { Button } from '../../ui/Button/index.js';
import { InputField } from '../../ui/Input/index.js';

// Password reveal is a composed control. The owning form supplies the
// current error; InputField owns labels and feedback, not password policy.
/** @param {{label: import('react').ReactNode, name?: string, value: string, onChange: import('react').ChangeEventHandler<HTMLInputElement>, busy?: boolean, reveal?: boolean, error?: string, onBlur?: import('react').FocusEventHandler<HTMLInputElement>}} props */
export default function NewPasswordField({ label, name = 'password', value, onChange, busy, reveal = true, error = '', onBlur }) {
  const id = useId();
  const common = useResources($ => $.common);
  const requirements = useResources($ => $.auth.validation.newPasswordRequirements);
  const [visible, setVisible] = useState(false);
  return <InputField id={id} name={name} label={label} type={visible ? 'text' : 'password'}
    labelAction={reveal && <Button type="button" variant="link" disabled={busy} aria-controls={id}
      aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? common.hide : common.show}</Button>}
    description={formatCopy(requirements, { min: MIN_PASSWORD_CHARACTERS, max: MAX_PASSWORD_BYTES })}
    required autoComplete="new-password" value={value} disabled={busy}
    error={error} onChange={onChange} onBlur={onBlur}/>;
}
