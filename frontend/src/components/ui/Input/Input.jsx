import React from 'react';
import styles from './Input.module.css';

export function Input({className='',type='text',...props}){
  const choice=type==='checkbox'||type==='radio';
  return <input {...props} type={type} className={[choice?'ui-choice':'ui-input',choice?styles.choice:styles.input,className].filter(Boolean).join(' ')}/>;
}

