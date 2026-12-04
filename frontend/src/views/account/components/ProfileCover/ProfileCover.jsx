import { formatCopy, useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import styles from './ProfileCover.module.css';
export default function ProfileCover({name='B'}){
  const copy=useResources($ => $.account.ProfileCover);
  const initial=(Array.from(name.trim())[0]||'B').toUpperCase();
  return <div className={styles.cover} role="group" aria-label={copy.default_profile_cover}>
    <div className={styles.avatar} role="img" aria-label={formatCopy(copy.avatarLabel,{initial})}>{initial}</div>
  </div>;
}
