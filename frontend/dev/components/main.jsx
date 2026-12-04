import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles/index.css';
import { Button } from '../../src/components/ui/Button/index.js';
import { InputField, Checkbox, Radio } from '../../src/components/ui/Input/index.js';
import { Form, FormActions } from '../../src/components/ui/Form/index.js';
import { Anchor } from '../../src/components/ui/Anchor/index.js';
import { ConfirmDialog } from '../../src/components/ui/ConfirmDialog/index.js';
import styles from './Showcase.module.css';

const variants = ['primary','secondary','outline','danger','destructive','ghost','link'];
const sizes = ['sm','md','lg','icon'];

function Arrow(){
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function Showcase(){
  const [theme,setTheme]=useState('light');
  const [submitted,setSubmitted]=useState(false);
  const [value,setValue]=useState('');
  const [invalid,setInvalid]=useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const inputRef=useRef(null);

  function chooseTheme(next){
    document.documentElement.dataset.theme=next;
    setTheme(next);
  }

  function submit(event){
    event.preventDefault();
    setSubmitted(true);
  }

  return <main className={styles.page}>
    <header>
      <h1>UI Foundation</h1>
      <p>Development only · Native HTML contracts · No application services</p>
      <div className={styles.row}>
        {['light','dark'].map(mode=><Button key={mode} variant="outline" aria-pressed={theme===mode} onClick={()=>chooseTheme(mode)}>{mode}</Button>)}
      </div>
    </header>
    <section className={styles.panel}>
      <h2>Button</h2>
      <div className={styles.row}>{variants.map(variant=><Button key={variant} variant={variant}>{variant}</Button>)}</div>
      <div className={styles.row}>{sizes.map(size=><Button key={size} size={size} aria-label={size==='icon'?'Icon button':undefined}>{size==='icon'?<Arrow/>:size}</Button>)}</div>
      <div className={styles.row}><Button loading>Saving</Button><Button disabled>Disabled</Button><Button leftIcon={<Arrow/>}>Left icon</Button><Button rightIcon={<Arrow/>}>Right icon</Button></div>
      <Button block>Block</Button>
    </section>
    <section className={styles.panel}>
      <h2>Fields and native events</h2>
      <div className="stack">
        <InputField label="Editable" ref={inputRef} value={value} onChange={event=>setValue(event.target.value)} description="The native change event supplies the value." error={invalid?'Example field error':''}/>
        <div className={styles.row}><Button variant="outline" onClick={()=>inputRef.current?.focus()}>Focus by ref</Button><Button variant="outline" aria-pressed={invalid} onClick={()=>setInvalid(current=>!current)}>Toggle error</Button></div>
        <InputField label="Read only" value="Read only value" readOnly/>
        <InputField label="Disabled" defaultValue="Unavailable" disabled/>
        <InputField as="textarea" label="Description" rows={3} placeholder="Enter text"/>
        <InputField as="select" label="Role" defaultValue=""><option value="">Choose a role</option><option value="member">Member</option><option value="owner">Owner</option></InputField>
        <label className="choice-label"><Checkbox defaultChecked/>Checkbox</label>
        <label className="choice-label"><Checkbox disabled/>Disabled checkbox</label>
        <fieldset><legend>Radio group</legend><div className={styles.row}><label className={styles.choice}><Radio name="demo-role" value="member" defaultChecked/>Member</label><label className={styles.choice}><Radio name="demo-role" value="owner"/>Owner</label></div></fieldset>
      </div>
    </section>
    <section className={styles.panel}>
      <h2>Modal confirmation</h2>
      <p>Check initial Cancel focus, Tab, Escape and focus restoration. No request is sent.</p>
      <Button variant="danger" onClick={() => { setConfirmation(''); setConfirmOpen(true); }}>Open confirmation</Button>
      {confirmation && <p role="status">{confirmation}</p>}
      {confirmOpen && <ConfirmDialog
        title="Confirm local action"
        description="This demonstration does not modify account data."
        action="Confirm"
        cancel={() => { setConfirmOpen(false); setConfirmation('Canceled'); }}
        confirm={() => { setConfirmOpen(false); setConfirmation('Confirmed locally'); }}
      />}
    </section>
    <section className={styles.panel}>
      <h2>Form and anchor</h2>
      <Form className="stack" onSubmit={submit} onReset={()=>setSubmitted(false)}>
        <InputField label="Required email" name="email" type="email" required/>
        <FormActions submitLabel="Submit locally"/>
        <Button variant="outline" type="reset">Reset</Button>
        {submitted&&<p role="status">Native submit received. No request sent.</p>}
      </Form>
      <Anchor href="#root">Native anchor</Anchor>
    </section>
  </main>;
}

if (import.meta.env.DEV) {
  createRoot(document.getElementById('root')).render(<Showcase/>);
}
