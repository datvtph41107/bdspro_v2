import { Form } from '../../../components/ui/Form/index.js';
import { teamProfileRules, taglineLength, TAGLINE_MAX_LENGTH } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { LogoPicker } from '../../../components/team/TeamAvatar/index.js';
import styles from './TeamProfile.module.css';
import teamStyles from '../../../components/team/TeamLayout/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React,{useState} from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { pagePath } from '~/routes/location.js';

export default function TeamProfile() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,revision,detail,busy,change,back}) =>
    <TeamProfileForm key={teamId+':'+revision} detail={detail} teamHref={location.origin+pagePath(routePrivate.teamProfile.id,teamId)} busy={busy} save={change} back={back}/>}</TeamPage>
    </>
  );
}

function TeamProfileForm({detail,teamHref,busy,save,back}){
  const copy=useResources($ => $.teams.TeamProfile);
  const team=detail.workspace;
  const [name,setName]=useState(team.name),[tagline,setTagline]=useState(team.tagline||''),[color,setColor]=useState(team.logoColor||'pink');
  const owner=detail.role==='owner';

  const form=useFormValidation({name,tagline},teamProfileRules);
  const changed=name.trim()!==team.name||tagline.trim()!==(team.tagline||'')||color!==(team.logoColor||'pink');
  return <section className={styles.profile}>
    <header className={teamStyles.heading}><h2 className={teamStyles.title}>{copy.team_profile}</h2><Button variant="outline" disabled={busy} onClick={back}>{copy.back_to_teams}</Button></header>
    <h3 className={teamStyles.sectionTitle}>{copy.profile_and_cover_photo}</h3><div className={styles.cover}><div className={styles.coverLogo}><LogoPicker name={name} color={color} onChange={setColor} busy={busy||!owner}/></div></div>
    <Form noValidate className={styles.profileForm} onSubmit={e=>{e.preventDefault();if(!busy&&owner&&changed&&form.validate())save({action:'update_team_profile',name:name.trim(),tagline:tagline.trim(),logoColor:color})}}>
      <h3 className={teamStyles.sectionTitle}>{copy.profile_details}</h3>
      <InputField label={copy.team_name} description={copy.your_team_name_as_you} name="name" required value={name} disabled={busy||!owner} {...form.field('name', e=>setName(e.target.value))}/>
      <InputField as="textarea" label={copy.tagline} description={copy.add_a_tagline_to_help} counter={`${taglineLength(tagline)}/${TAGLINE_MAX_LENGTH}`} name="tagline" value={tagline} disabled={busy||!owner} placeholder={copy.example_manage_your_real_estate} {...form.field('tagline', e=>setTagline(e.target.value))}/>
      <InputField label={copy.team_url} description={copy.use_this_address_to_access} readOnly value={teamHref}/>
      <div className={styles.unavailableControl}><span>{copy.favicon}</span><small>{copy.custom_favicon_upload_is_not}</small><Button variant="outline" disabled>{copy.upload}</Button></div>
      {!owner&&<p>{copy.only_the_team_owner_can}</p>}
      <Button type="submit" disabled={busy||!owner||!changed}>{copy.update_team_profile}</Button>
    </Form>
  </section>;
}
