import React from 'react';
import { useLocale, renderMessage } from '../core/i18n/index.js';
export default function ReadFailure({ failure }) {
  const snapshot = useLocale();
  return failure ? <div className="error" role="alert">{renderMessage(failure, snapshot)}</div> : null;
}
