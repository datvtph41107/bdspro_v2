import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../Button/Button.jsx';
import styles from './Breadcrumb.module.css';
export function Breadcrumb({items,busy=false}){
  const copy=useResources('components', 'Breadcrumb');
  return <nav aria-label={copy.breadcrumb} className={styles.breadcrumb}>{items.map((item,index)=><React.Fragment key={item.label}>
    {index>0&&<span aria-hidden="true">›</span>}
    {item.onClick?<Button variant="ghost" type="button" disabled={busy} onClick={item.onClick}>{item.label}</Button>:<span aria-current="page">{item.label}</span>}
  </React.Fragment>)}</nav>;
}
