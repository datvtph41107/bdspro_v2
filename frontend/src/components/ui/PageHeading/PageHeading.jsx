import React from 'react';
import styles from './PageHeading.module.css';

export default function PageHeading({ title, subtitle, resourceKey, className }) {
  return <>
    <h2 className={[styles.heading, className].filter(Boolean).join(' ')}
      data-i18n-key={import.meta.env.DEV && resourceKey ? resourceKey + '.title' : undefined}>{title}</h2>
    {subtitle && <p className={styles.subtitle}
      data-i18n-key={import.meta.env.DEV && resourceKey ? resourceKey + '.subtitle' : undefined}>{subtitle}</p>}
  </>;
}
