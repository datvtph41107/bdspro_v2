import { Form } from '../../../components/ui/Form/index.js';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createTeamSchema } from '~/schemas/workspace.schema.ts';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { Breadcrumb } from '../../../components/ui/Breadcrumb/index.js';
import { LogoPicker } from '../../../components/team/TeamAvatar/index.js';
import styles from './CreateTeam.module.css';
import teamStyles from '../../../components/team/TeamLayout/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import React from 'react';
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
  const validation = useResources($ => $.auth.validation);
  const { register, control, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(createTeamSchema),
    defaultValues: { name: '', logoColor: 'orange' },
    mode: 'onTouched',
  });
  const [name, color] = useWatch({ control, name: ['name', 'logoColor'] });
  const submitting = busy || formState.isSubmitting;
  const nameError = formState.errors.name?.message;
  const submit = handleSubmit(async values => {
    if (busy) return;
    await create({ name: values.name.trim(), kind: 'team', logoColor: values.logoColor });
  });
  return <section className={styles.create}>
    <Breadcrumb busy={submitting} items={[{label:copy.teams,onClick:back},{label:copy.create_team}]}/>
    <h2>{copy.set_up_your_team}</h2>
    <Form noValidate onSubmit={submit} aria-busy={submitting}>
      <div className={styles.createIdentity}><div className={styles.name}><InputField label={copy.team_name} required disabled={submitting} autoFocus error={nameError ? validation[nameError] || '' : ''} {...register('name')}/></div><LogoPicker name={name} color={color} onChange={value => setValue('logoColor', value, { shouldDirty: true })} busy={submitting}/></div>
      <InputField label={copy.url} description={copy.you_ll_use_this_url} readOnly value={teamHrefTemplate}/>
      <small>{copy.the_team_url_is_assigned}</small>
      <div className={teamStyles.actions}><Button type="submit" disabled={submitting}>{submitting?copy.creating:copy.create_team_2}</Button><Button variant="secondary" disabled={submitting} onClick={back}>{copy.cancel}</Button></div>
      <p>{copy.you_can_change_the_details}</p>
    </Form>
  </section>;
}
