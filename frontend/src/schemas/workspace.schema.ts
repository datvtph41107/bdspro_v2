import { z } from 'zod';
import { decodeSchema, isBoundedID, isDate } from '../core/http/contract.ts';
import { workspaceNameIssue, taglineIssue } from '../core/validation/workspace.js';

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

// Explicit Go/SQL response projections. Do not admit undeclared fields into
// UI state or a future RTK Query cache. Team grants remain server-authorized.
const id = z.string().refine(isBoundedID);
const date = z.string().refine(isDate);
const role = z.enum(['owner', 'editor', 'viewer']);
const memberRole = z.enum(['editor', 'viewer']);

const workspaceSchema = z.object({
    id,
    name: z.string(),
    kind: z.enum(['personal', 'team']),
    tagline: z.string(),
    logoColor: z.string(),
});

const memberSchema = z.object({
    userID: id,
    username: z.string(),
    displayName: z.string(),
    role,
});

const invitationSchema = z.object({
    id,
    role: memberRole,
    expiresAt: date,
});

const listWorkspaceSchema = workspaceSchema.extend({ role });
const listInvitationSchema = invitationSchema.extend({
    workspaceID: id,
    name: z.string(),
});
const detailInvitationSchema = invitationSchema.extend({
    username: z.string(),
    displayName: z.string(),
});

export const workspaceListSchema = z.object({
    workspaces: z.array(listWorkspaceSchema),
    invitations: z.array(listInvitationSchema),
}).refine(({ workspaces, invitations }) =>
    new Set(workspaces.map(item => item.id)).size === workspaces.length &&
    new Set(invitations.map(item => item.id)).size === invitations.length &&
    workspaces.every(item => item.kind !== 'personal' || item.role === 'owner'),
);

const workspaceDetailSchema = z.object({
    workspace: workspaceSchema.extend({ ownerID: id }),
    role,
    members: z.array(memberSchema),
    invitations: z.array(detailInvitationSchema),
    teamAccessExpiresAt: date.optional(),
}).refine(({ workspace, role, members, invitations, teamAccessExpiresAt }) =>
    new Set(members.map(item => item.userID)).size === members.length &&
    new Set(invitations.map(item => item.id)).size === invitations.length &&
    (workspace.kind === 'team' ? teamAccessExpiresAt !== undefined : role === 'owner'),
);

const createdWorkspaceSchema = z.object({
    status: z.literal('workspace_created'),
    id,
});

const workspaceAccessSchema = z.object({
    status: z.literal('workspace_access_active'),
    teamAccessExpiresAt: date.optional(),
});

const workspaceChangeActions = z.enum([
    'rename', 'update_team_profile', 'invite', 'revoke_invite',
    'change_role', 'remove_member', 'transfer', 'leave', 'leave_and_delete', 'delete',
    'revoke_team_sessions',
]);

const invitationActions = z.enum(['accept', 'decline']);

export type WorkspaceList = z.infer<typeof workspaceListSchema>;
export type WorkspaceDetail = z.infer<typeof workspaceDetailSchema>;
export type WorkspaceMemberRole = z.infer<typeof memberRole>;
export type WorkspaceInvitationAction = z.infer<typeof invitationActions>;

export function decodeWorkspaceList(data: unknown): WorkspaceList {
    return decodeSchema(data, workspaceListSchema);
}

export function decodeWorkspace(data: unknown, requestedId?: string): WorkspaceDetail {
    const result = decodeSchema(data, workspaceDetailSchema);
    if (requestedId !== undefined && result.workspace.id !== requestedId) {
        throw new Error('unexpected_response');
    }
    return result;
}

export function decodeCreatedWorkspace(data: unknown) {
    return decodeSchema(data, createdWorkspaceSchema);
}

export function decodeWorkspaceAccess(data: unknown) {
    return decodeSchema(data, workspaceAccessSchema);
}

export function decodeWorkspaceChange(data: unknown, action: unknown) {
    const validAction = decodeSchema(action, workspaceChangeActions);
    const status = validAction === 'revoke_team_sessions'
        ? 'team_sessions_revoked'
        : 'workspace_updated';
    return decodeSchema(data, z.object({ status: z.literal(status) }));
}

export function decodeInvitationResponse(data: unknown, action: unknown) {
    const validAction = decodeSchema(action, invitationActions);
    const status = validAction === 'accept' ? 'invitation_accepted' : 'invitation_declined';
    return decodeSchema(data, z.object({ status: z.literal(status) }));
}
