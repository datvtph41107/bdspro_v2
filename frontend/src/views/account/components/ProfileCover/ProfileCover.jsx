import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import styles from './ProfileCover.module.css';
export default function ProfileCover({name='B'}){
  const copy=useResources($ => $.account.ProfileCover);
  const initial=(name.trim()[0]||'B').toUpperCase();
  return <div className={styles.cover} aria-label={copy.default_profile_cover}>
    <div className={styles.avatar} aria-label={'Profile avatar '+initial}>{initial}</div>
  </div>;
}
