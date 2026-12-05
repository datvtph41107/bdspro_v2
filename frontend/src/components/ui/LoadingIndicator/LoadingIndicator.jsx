import React from 'react';
import { useResources } from '~/core/i18n/index.js';
import styles from './LoadingIndicator.module.css';

/** @param {{label?: string, variant?: 'progress'|'skeleton'|'screen'|'inline'}} props */
export default function LoadingIndicator({ label, variant = 'progress' }) {
  const common = useResources($ => $.common);
  const text = label ?? common.loading;
  return (
    <div className={styles.indicator} data-variant={variant} role="status" aria-busy="true">
      {variant === 'skeleton' ? (
        <div className={styles.skeleton} aria-hidden="true"><span/><span/><span/></div>
      ) : (
        <span className={styles.track} aria-hidden="true"><span/></span>
      )}
      <span>{text}</span>
    </div>
  );
}
