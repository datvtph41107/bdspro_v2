import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form } from '~/components/ui/Form';
import { Button } from '~/components/ui/Button';
import { InputField } from '~/components/ui/Input';
import { LogoPicker } from '~/components/team/TeamAvatar';
import { useResources } from '~/core/i18n/index.js';
import { taglineLength, TAGLINE_MAX_LENGTH } from '~/core/validation/workspace.js';
import { teamProfileSchema } from '~/schemas/workspace.schema.ts';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import { pagePath } from '~/routes/location.ts';
import TeamPage from '~/views/teams/TeamPage';
import teamStyles from '~/components/team/TeamLayout/index.js';
import styles from './TeamProfile.module.css';

export default function TeamProfile() {
    return (
        <>
            <PageFeedback />
            <TeamPage>
                {({ teamId, revision, detail, busy, change, back }) => (
                    <TeamProfileForm
                        key={teamId + ':' + revision}
                        detail={detail}
                        teamHref={location.origin + pagePath(routePrivate.teamProfile.id, teamId)}
                        busy={busy}
                        save={change}
                        back={back}
                    />
                )}
            </TeamPage>
        </>
    );
}

function TeamProfileForm({ detail, teamHref, busy, save, back }) {
    const copy = useResources($ => $.teams.TeamProfile);
    const validation = useResources($ => $.auth.validation);
    const team = detail.workspace;
    const owner = detail.role === 'owner';
    const { register, control, setValue, handleSubmit, formState } = useForm({
        resolver: zodResolver(teamProfileSchema),
        defaultValues: {
            name: team.name,
            tagline: team.tagline || '',
            logoColor: team.logoColor || 'pink',
        },
        mode: 'onTouched',
    });
    const [name, tagline, color] = useWatch({
        control,
        name: ['name', 'tagline', 'logoColor'],
    });
    const submitting = busy || formState.isSubmitting;
    const changed = name.trim() !== team.name ||
        tagline.trim() !== (team.tagline || '') ||
        color !== (team.logoColor || 'pink');
    const nameError = formState.errors.name?.message;
    const taglineError = formState.errors.tagline?.message;
    const submit = handleSubmit(async values => {
        if (busy || !owner || !changed) return;
        await save({
            action: 'update_team_profile',
            name: values.name.trim(),
            tagline: values.tagline.trim(),
            logoColor: values.logoColor,
        });
    });

    return (
        <section className={styles.profile}>
            <header className={teamStyles.heading}>
                <h2 className={teamStyles.title}>{copy.team_profile}</h2>
                <Button variant="outline" disabled={submitting} onClick={back}>
                    {copy.back_to_teams}
                </Button>
            </header>
            <h3 className={teamStyles.sectionTitle}>{copy.profile_and_cover_photo}</h3>
            <div className={styles.cover}>
                <div className={styles.coverLogo}>
                    <LogoPicker
                        name={name}
                        color={color}
                        onChange={value => setValue('logoColor', value, { shouldDirty: true })}
                        busy={submitting || !owner}
                    />
                </div>
            </div>
            <Form noValidate className={styles.profileForm} onSubmit={submit} aria-busy={submitting}>
                <h3 className={teamStyles.sectionTitle}>{copy.profile_details}</h3>
                <InputField
                    label={copy.team_name}
                    description={copy.your_team_name_as_you}
                    required
                    disabled={submitting || !owner}
                    error={nameError ? validation[nameError] || '' : ''}
                    {...register('name')}
                />
                <InputField
                    as="textarea"
                    label={copy.tagline}
                    description={copy.add_a_tagline_to_help}
                    counter={`${taglineLength(tagline)}/${TAGLINE_MAX_LENGTH}`}
                    disabled={submitting || !owner}
                    placeholder={copy.example_manage_your_real_estate}
                    error={taglineError ? validation[taglineError] || '' : ''}
                    {...register('tagline')}
                />
                <InputField
                    label={copy.team_url}
                    description={copy.use_this_address_to_access}
                    readOnly
                    value={teamHref}
                />
                <div className={styles.unavailableControl}>
                    <span>{copy.favicon}</span>
                    <small>{copy.custom_favicon_upload_is_not}</small>
                    <Button variant="outline" disabled>{copy.upload}</Button>
                </div>
                {!owner && <p>{copy.only_the_team_owner_can}</p>}
                <Button type="submit" disabled={submitting || !owner || !changed}>
                    {copy.update_team_profile}
                </Button>
            </Form>
        </section>
    );
}
