import { z } from 'zod';
import { workspaceNameIssue } from '~/core/validation/workspace.js';

// The existing workspace name invariant is shared with team profile until
// that form also migrates. Do not implement a second Unicode length rule.
export const createTeamSchema = z.object({
    name: z.string().superRefine((value, context) => {
        const issue = workspaceNameIssue(value);
        if (issue) context.addIssue({ code: 'custom', message: issue });
    }),
    logoColor: z.enum(['pink', 'orange', 'blue', 'purple', 'green']),
});

export type CreateTeamValues = z.infer<typeof createTeamSchema>;
