import React from 'react';
import styles from './Settings.module.css';

export function SettingGroup({title,tone='default',children}){
  return <section className="ui-setting-section">
    {title&&<h3 className={styles.heading}>{title}</h3>}
    <div className={styles.group} data-tone={tone}>{children}</div>
  </section>;
}

