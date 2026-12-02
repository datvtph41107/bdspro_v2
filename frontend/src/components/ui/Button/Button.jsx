import React from 'react';
import styles from './Button.module.css';

export function Button({variant='primary',size='md',block=false,layout='default',type='button',className='',children,...props}){
  return <button {...props} type={type} className={['ui-button',styles.button,className].filter(Boolean).join(' ')}
    data-variant={variant} data-size={size} data-block={block} data-layout={layout}>{children}</button>;
}

