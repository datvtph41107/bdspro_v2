import React from 'react';
import { useResources } from '~/core/i18n/index.js';
import styles from './LoadingIndicator.module.css';

/** @param {{label?: string, variant?: 'progress'|'skeleton'|'screen'|'inline', shape?: 'default'|'table'|'list'|'cards'}} props */
export default function LoadingIndicator({ label, variant = 'progress', shape = 'default' }) {
  const common = useResources($ => $.common);
  const text = label ?? common.loading;
  return (
    <div className={styles.indicator} data-variant={variant} role="status">
      {variant === 'skeleton' ? (
        <div className={styles.skeleton} data-shape={shape} aria-hidden="true">
          {shape === 'default' ? <><span/><span/><span/></> :
            Array.from({length:shape === 'cards' ? 2 : shape === 'table' ? 4 : 3},(_,index)=>(
              <div key={index} className={styles.placeholderRow}>
                {shape !== 'table' && <span className={styles.placeholderAvatar}/>}
                <div className={styles.placeholderText}><span/><span/></div>
                {shape === 'table' && <><span className={styles.placeholderCell}/><span className={styles.placeholderCell}/></>}
              </div>
            ))}
        </div>
      ) : (
        <span className={styles.track} aria-hidden="true"><span/></span>
      )}
      <span>{text}</span>
    </div>
  );
}
