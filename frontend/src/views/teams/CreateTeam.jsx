import React,{useState} from 'react';
import { Button,Input,Breadcrumb } from '../../components/ui/index.jsx';
import { LogoPicker } from '../../components/team/TeamAvatar.jsx';
import styles from './Teams.module.css';
export default function CreateTeam({busy,create,back}){
  const [name,setName]=useState(''),[color,setColor]=useState('orange');
  return <section className={styles.create}>
    <Breadcrumb busy={busy} items={[{label:'Teams',onClick:back},{label:'Create team'}]}/>
    <h2>Set up your team</h2>
    <form onSubmit={e=>{e.preventDefault();create({name:name.trim(),kind:'team',logoColor:color})}}>
      <div className={styles.createIdentity}><label>Team name<Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} disabled={busy} autoFocus/></label><LogoPicker name={name} color={color} onChange={setColor} busy={busy}/></div>
      <label>URL<small>You'll use this URL to access your BDSPro team.</small><Input readOnly value={location.origin+'/workspaces/{team-id}/settings/profile'}/></label>
      <small>The team URL is assigned when you create the team.</small>
      <div className={styles.actions}><Button type="submit" disabled={busy||!name.trim()}>{busy?'Creating…':'Create Team'}</Button><Button variant="secondary" disabled={busy} onClick={back}>Cancel</Button></div>
      <p>You can change the details later in team settings.</p>
    </form>
  </section>;
}
