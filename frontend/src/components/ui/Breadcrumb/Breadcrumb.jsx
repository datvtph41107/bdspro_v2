import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../Button/index.js';
import styles from './Breadcrumb.module.css';
/** @param {{items: Array<{label: string, onClick?: import('react').MouseEventHandler<HTMLButtonElement>}>, busy?: boolean}} props */
export function Breadcrumb({items,busy=false}){
  const copy=useResources($ => $.components.Breadcrumb);
  // Breadcrumb slots are ordered by navigation depth, not translated labels.
  return <nav aria-label={copy.breadcrumb} className={styles.breadcrumb}>{items.map((item,index)=><React.Fragment key={index}>
    {index>0&&<span aria-hidden="true">›</span>}
    {item.onClick?<Button variant="ghost" type="button" disabled={busy} onClick={item.onClick}>{item.label}</Button>:<span aria-current={index === items.length - 1 ? 'page' : undefined}>{item.label}</span>}
  </React.Fragment>)}</nav>;
}
