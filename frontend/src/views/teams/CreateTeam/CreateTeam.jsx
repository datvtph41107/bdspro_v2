import { Form } from '../../../components/ui/Form/index.js';
import { createTeamRules } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { useResources } from '../../../core/i18n/index.js';
import React,{useState} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input, InputField } from '../../../components/ui/Input/index.js';
import { Breadcrumb } from '../../../components/ui/Breadcrumb/index.js';
import { LogoPicker } from '../../../components/team/TeamAvatar/index.js';
import styles from './CreateTeam.module.css';
export default function CreateTeam({busy,create,back}){
  const copy=useResources('teams', 'CreateTeam');
  const [name,setName]=useState(''),[color,setColor]=useState('orange');
  const validation=useResources('auth','validation');
  const form=useFormValidation({name},createTeamRules);
  return <section className={styles.create}>
    <Breadcrumb busy={busy} items={[{label:copy.teams,onClick:back},{label:copy.create_team}]}/>
    <h2>{copy.set_up_your_team}</h2>
    <Form noValidate onSubmit={e=>{e.preventDefault();if(busy||!form.validate())return;create({name:name.trim(),kind:'team',logoColor:color})}}>
      <div className={styles.createIdentity}><div className={styles.name}><InputField label={copy.team_name} name="name" required value={name} onChange={e=>setName(e.target.value)} disabled={busy} autoFocus error={validation[form.issue('name')]||''} onBlur={()=>form.touch('name')}/></div><LogoPicker name={name} color={color} onChange={setColor} busy={busy}/></div>
      <label>{copy.url}<small>{copy.you_ll_use_this_url}</small><Input readOnly value={location.origin+'/workspaces/{team-id}/settings/profile'}/></label>
      <small>{copy.the_team_url_is_assigned}</small>
      <div className={styles.actions}><Button type="submit" disabled={busy}>{busy?copy.creating:copy.create_team_2}</Button><Button variant="secondary" disabled={busy} onClick={back}>{copy.cancel}</Button></div>
      <p>{copy.you_can_change_the_details}</p>
    </Form>
  </section>;
}
