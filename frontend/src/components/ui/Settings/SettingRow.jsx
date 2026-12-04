import React from 'react';
import styles from './Settings.module.css';

/** @param {{title: import('react').ReactNode, description?: import('react').ReactNode, action?: import('react').ReactNode, children?: import('react').ReactNode}} props */
export function SettingRow({title,description,action,children}){
  const hasAction = action != null && action !== false;
  return <div className={hasAction ? styles.row + ' ' + styles.withAction : styles.row}>
    <div className={styles.copy}><h3>{title}</h3>{description&&<p>{description}</p>}{children}</div>
    {hasAction && <div className={styles.action}>{action}</div>}
  </div>;
}
