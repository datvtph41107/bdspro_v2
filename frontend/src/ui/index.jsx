import React from 'react';
import './ui.css';

// Presentation only. Native props, validation, events and form semantics pass through.
export function Button({variant='primary',size='md',block=false,layout='default',className='',children,...props}){
  return <button {...props} className={['ui-button',className].filter(Boolean).join(' ')}
    data-variant={variant} data-size={size} data-block={block} data-layout={layout}>{children}</button>;
}

export function Input({className='',type='text',...props}){
  const choice=type==='checkbox'||type==='radio';
  return <input {...props} type={type} className={[choice?'ui-choice':'ui-input',className].filter(Boolean).join(' ')}/>;
}

export function Select({className='',children,...props}){
  return <select {...props} className={['ui-input',className].filter(Boolean).join(' ')}>{children}</select>;
}

export function SettingGroup({title,tone='default',children}){
  return <section className="ui-setting-section">
    <h3 className="ui-setting-heading">{title}</h3>
    <div className="ui-setting-group" data-tone={tone}>{children}</div>
  </section>;
}

export function SettingRow({title,description,action,children}){
  return <div className="ui-setting-row">
    <div className="ui-setting-copy"><h3>{title}</h3>{description&&<p>{description}</p>}{children}</div>
    <div className="ui-setting-action">{action}</div>
  </div>;
}
