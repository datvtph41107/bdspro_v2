import React from 'react';
import styles from './ProfileCover.module.css';
export default function ProfileCover({name='B'}){
  const initial=(name.trim()[0]||'B').toUpperCase();
  return <div className={styles.cover} aria-label="Default profile cover">
    <div className={styles.avatar} aria-label={'Profile avatar '+initial}>{initial}</div>
  </div>;
}
