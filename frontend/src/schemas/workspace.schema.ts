import { z } from 'zod';
import { workspaceNameIssue, taglineIssue } from '~/core/validation/workspace.js';

// Shared domain constraints: creation and profile editing use the same name and color schema.
export const createTeamSchema = z.object({
    name: z.string().superRefine((value, context) => {
        const issue = workspaceNameIssue(value);
        if (issue) context.addIssue({ code: 'custom', message: issue });
    }),
    logoColor: z.enum(['pink', 'orange', 'blue', 'purple', 'green']),
});

export type CreateTeamValues = z.infer<typeof createTeamSchema>;

export const teamProfileSchema = createTeamSchema.extend({
    tagline: z.string().superRefine((value, context) => {
        const issue = taglineIssue(value);
        if (issue) context.addIssue({ code: 'custom', message: issue });
    }),
});

export type TeamProfileValues = z.infer<typeof teamProfileSchema>;
