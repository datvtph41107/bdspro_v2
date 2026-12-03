import React from 'react';
import styles from './Settings.module.css';

/** @param {{title?: import('react').ReactNode, children?: import('react').ReactNode}} props */
export function SettingGroup({title,children}){
  return <section className="ui-setting-section">
    {title&&<h3 className={styles.heading}>{title}</h3>}
    <div className={styles.group}>{children}</div>
  </section>;
}

