import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useState } from 'react';
import { staleOperation } from '~/hooks/useAction.js';
import { useRouteAction } from '~/hooks/useRouteAction.js';
import { useSession, useFieldErrors } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publicProfileHref } from '~/routes/public-entry.js';
import { routePrivate } from '~/config/routes.config.js';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox, Radio } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import styles from './Profile.module.css';
import ProfileCover from '../components/ProfileCover/index.js';
import { occupations as occupationValues, onboardingRules, profileRules, bioLength, BIO_MAX_LENGTH } from '../../../core/validation/profile.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function Profile() {
  const heading = usePageCopy();
  const { page } = useNavigation();
  const { profile } = useSession();
  const { onProfileSaved } = useSessionActions();
  const { busy } = useOperation();
  const { serverErrors, clearFieldError } = useFieldErrors();
  const run = useRouteAction();
  const saveProfile = input => run(async ({record, current, page: origin}) => {
    const { submitProfile } = await import('~/app/actions/account-actions.js');
    if (!current()) return staleOperation;
    const data = await submitProfile(record, input, current);
    if (data && current()) return onProfileSaved(record, data, origin);
    return staleOperation;
  }, profile?.user?.username ? undefined : 'save-editable-username');
  const profileHref = profile?.details?.isPublic && profile?.user?.username
    ? publicProfileHref(profile.user.username) : null;
  const copy=useResources($ => $.account.Profile);
  const {user,details:savedDetails}=profile;
  const [displayName,setDisplayName]=useState(user.displayName||'');
  const [username,setUsername]=useState(user.username||'');
  const [occupation,setOccupation]=useState(profile.occupation||'');
  const [details,setDetails]=useState(savedDetails);

  const form=useFormValidation({displayName,username,occupation,...details},page===routePrivate.onboarding.id?onboardingRules:profileRules,serverErrors,clearFieldError);

  async function submit(event){
    event.preventDefault();
    if(busy||!form.validate())return;
    const result=await saveProfile({displayName,username,occupation,...(page===routePrivate.profile.id?{details}:{})});
    if(result.status==='completed'&&result.value){
      const canonical=result.value;
      setDisplayName(canonical.user.displayName);setUsername(canonical.user.username||'');
      setOccupation(canonical.occupation);setDetails(canonical.details);form.reset();
    }
  }
  const occupations=occupationValues.map(id=>[id,copy[id]]);
  const occupationError = form.message('occupation');
  const field=(key,value)=>setDetails(previous=>({...previous,[key]:value}));
  const changed=occupation!==profile.occupation || displayName.trim()!==user?.displayName || username.trim()!==user?.username || details.isPublic!==savedDetails.isPublic || details.bio!==savedDetails.bio || details.website!==savedDetails.website || details.twitterUsername!==savedDetails.twitterUsername || details.githubUsername!==savedDetails.githubUsername;
  // Occupation is retained from onboarding. It is not a public role or permission.
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    {page===routePrivate.onboarding.id ? <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField label={copy.what_is_your_name} name="displayName" required disabled={busy} value={displayName} {...form.field('displayName', e=>setDisplayName(e.target.value))}/>
    <InputField label={copy.username} name="username" required autoComplete="username" readOnly={Boolean(user?.username)} value={username} disabled={busy} {...form.field('username',e=>setUsername(e.target.value))}/>
    <fieldset className={styles.occupation}><legend>{copy.what_best_describes_your_role}</legend><div>{occupations.map(([value,label])=><label key={value} className={occupation===value?styles.selected:''}><Radio name="occupation" value={value} checked={occupation===value} disabled={busy} onChange={()=>setOccupation(value)} required/>{label}</label>)}</div>{occupationError&&<p role="alert" className="error">{occupationError}</p>}</fieldset>
    <FormActions submitLabel={copy.continue} busy={busy}/>
    </Form> : <div className={styles.profile}>
    <div className={styles.toolbar}><Button variant="outline" disabled={busy||!profileHref} onClick={()=>{if(profileHref)window.open(profileHref,'_blank','noopener,noreferrer')}}>{copy.view_your_profile}</Button></div>
    <section><h3>{copy.profile_picture_and_cover}</h3><ProfileCover name={user?.displayName||displayName||username}/></section>
    <Form noValidate className={styles.form} onSubmit={submit}>
      <section><h3>{copy.profile_details}</h3>
        <InputField label={copy.name} description={copy.your_name_as_you_d} name="displayName" required value={displayName} disabled={busy} {...form.field('displayName', e=>setDisplayName(e.target.value))}/>
        <InputField label={copy.username} description={copy.your_username_can_be_used} name="username" required autoComplete="username" readOnly={Boolean(user?.username)} value={username} disabled={busy} {...form.field('username',e=>setUsername(e.target.value))}/>
      </section>
      <section><h3>{copy.public_profile}</h3>
        <label className={styles.choice}><Checkbox checked={details.isPublic} disabled={busy} onChange={e=>field('isPublic',e.target.checked)}/><span>{copy.make_my_profile_public}<small>{copy.this_will_allow_others_to}</small></span></label>
        {!savedDetails.isPublic&&<small>{copy.save_your_public_profile_to}</small>}
      </section>
      <section><h3>{copy.tell_people_more_about_you}</h3><p>{copy.let_people_know_who_you}</p>
        <InputField as="textarea" label={copy.bio} counter={`${bioLength(details.bio)}/${BIO_MAX_LENGTH}`} name="bio" value={details.bio} rows={4} disabled={busy} {...form.field('bio', e=>field('bio',e.target.value))}/>
        <InputField label={copy.website} name="website" type="url" placeholder={copy.https} value={details.website} disabled={busy} {...form.field('website', e=>field('website',e.target.value))}/>
        <InputField label={copy.twitter_username} name="twitterUsername" value={details.twitterUsername} disabled={busy} {...form.field('twitterUsername', e=>field('twitterUsername',e.target.value))}/>
        <InputField label={copy.github_username} name="githubUsername" value={details.githubUsername} disabled={busy} {...form.field('githubUsername', e=>field('githubUsername',e.target.value))}/>
      </section>
      {!occupation&&<InputField as="select" label={copy.occupation} name="occupation" {...form.field('occupation', e=>setOccupation(e.target.value))} required value={occupation} disabled={busy}><option value="">{copy.select_your_role}</option>{occupations.map(([id,label])=><option key={id} value={id}>{label}</option>)}</InputField>}
      <Button type="submit" disabled={busy||!changed}>{copy.update_profile}</Button>
    </Form>
    </div>}
  </>;
}
