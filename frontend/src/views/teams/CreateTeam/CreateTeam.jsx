import { Form } from '../../../components/ui/Form/index.js';
import { createTeamRules } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { Breadcrumb } from '../../../components/ui/Breadcrumb/index.js';
import { LogoPicker } from '../../../components/team/TeamAvatar/index.js';
import styles from './CreateTeam.module.css';
import teamStyles from '../../../components/team/TeamLayout/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import React,{useState} from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { routePath } from '~/routes/pages.js';
import { routePrivate } from '~/config/routes.config.js';

export default function CreateTeam() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({busy,create,back}) => <CreateTeamForm teamHrefTemplate={location.origin+routePath(routePrivate.teamProfile.id).replace(':teamId','{team-id}')} busy={busy} create={create} back={back}/>}</TeamPage>
    </>
  );
}

function CreateTeamForm({busy,create,back,teamHrefTemplate}){
  const copy=useResources($ => $.teams.CreateTeam);
  const [name,setName]=useState(''),[color,setColor]=useState('orange');

  const form=useFormValidation({name},createTeamRules);
  return <section className={styles.create}>
    <Breadcrumb busy={busy} items={[{label:copy.teams,onClick:back},{label:copy.create_team}]}/>
    <h2>{copy.set_up_your_team}</h2>
    <Form noValidate onSubmit={e=>{e.preventDefault();if(busy||!form.validate())return;create({name:name.trim(),kind:'team',logoColor:color})}}>
      <div className={styles.createIdentity}><div className={styles.name}><InputField label={copy.team_name} name="name" required value={name} disabled={busy} autoFocus {...form.field('name', e=>setName(e.target.value))}/></div><LogoPicker name={name} color={color} onChange={setColor} busy={busy}/></div>
      <InputField label={copy.url} description={copy.you_ll_use_this_url} readOnly value={teamHrefTemplate}/>
      <small>{copy.the_team_url_is_assigned}</small>
      <div className={teamStyles.actions}><Button type="submit" disabled={busy}>{busy?copy.creating:copy.create_team_2}</Button><Button variant="secondary" disabled={busy} onClick={back}>{copy.cancel}</Button></div>
      <p>{copy.you_can_change_the_details}</p>
    </Form>
  </section>;
}
