import { z } from 'zod';
import { decodeSchema, isBoundedID, isDate } from '../../core/http/contract.ts';

// Preserve existing wire fields while workspace callers are migrated.
// These are fresh, explicit reads, not an RTK Query cache contract.
const id = z.string().refine(isBoundedID);
const date = z.string().refine(isDate);
const role = z.enum(['owner', 'editor', 'viewer']);
const memberRole = z.enum(['editor', 'viewer']);

const workspaceSchema = z.looseObject({
    id,
    name: z.string(),
    kind: z.enum(['personal', 'team']),
    tagline: z.string(),
    logoColor: z.string(),
});

const memberSchema = z.looseObject({
    userID: id,
    username: z.string(),
    displayName: z.string(),
    role,
});

const invitationSchema = z.looseObject({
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

const workspaceListSchema = z.looseObject({
    workspaces: z.array(listWorkspaceSchema),
    invitations: z.array(listInvitationSchema),
}).refine(({ workspaces, invitations }) =>
    new Set(workspaces.map(item => item.id)).size === workspaces.length &&
    new Set(invitations.map(item => item.id)).size === invitations.length,
);

const workspaceDetailSchema = z.looseObject({
    workspace: workspaceSchema.extend({ ownerID: id }),
    role,
    members: z.array(memberSchema),
    invitations: z.array(detailInvitationSchema),
    teamAccessExpiresAt: z.unknown().optional(),
}).refine(({ workspace, members, invitations, teamAccessExpiresAt }) =>
    new Set(members.map(item => item.userID)).size === members.length &&
    new Set(invitations.map(item => item.id)).size === invitations.length &&
    (workspace.kind !== 'team' || isDate(teamAccessExpiresAt)),
);

const createdWorkspaceSchema = z.looseObject({
    status: z.literal('workspace_created'),
    id,
});

const workspaceAccessSchema = z.looseObject({
    status: z.literal('workspace_access_active'),
    teamAccessExpiresAt: date.optional(),
});

const workspaceChangeActions = z.enum([
    'rename', 'update_team_profile', 'invite', 'revoke_invite',
    'change_role', 'remove_member', 'transfer', 'leave', 'leave_and_delete', 'delete',
    'revoke_team_sessions',
]);

const invitationActions = z.enum(['accept', 'decline']);

export function decodeWorkspaceList(data) {
    return decodeSchema(data, workspaceListSchema);
}

export function decodeWorkspace(data, requestedId) {
    const result = decodeSchema(data, workspaceDetailSchema);
    if (requestedId !== undefined && result.workspace.id !== requestedId) {
        throw new Error('unexpected_response');
    }
    return result;
}

export function decodeCreatedWorkspace(data) {
    return decodeSchema(data, createdWorkspaceSchema);
}

export function decodeWorkspaceAccess(data) {
    return decodeSchema(data, workspaceAccessSchema);
}

export function decodeWorkspaceChange(data, action) {
    const validAction = decodeSchema(action, workspaceChangeActions);
    const status = validAction === 'revoke_team_sessions'
        ? 'team_sessions_revoked'
        : 'workspace_updated';
    return decodeSchema(data, z.looseObject({ status: z.literal(status) }));
}

export function decodeInvitationResponse(data, action) {
    const validAction = decodeSchema(action, invitationActions);
    const status = validAction === 'accept' ? 'invitation_accepted' : 'invitation_declined';
    return decodeSchema(data, z.looseObject({ status: z.literal(status) }));
}
