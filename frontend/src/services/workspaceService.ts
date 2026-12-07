import { api } from '../core/http/api.ts';
import type { RequestOptions } from '../core/http/api.ts';
import {
    decodeWorkspace,
    decodeWorkspaceList,
    decodeCreatedWorkspace,
    decodeWorkspaceAccess,
    decodeWorkspaceChange,
    decodeInvitationResponse,
} from '../schemas/workspace.schema.ts';
import type {
    CreateTeamValues,
    TeamProfileValues,
    WorkspaceMemberRole,
    WorkspaceInvitationAction,
} from '../schemas/workspace.schema.ts';

type CreateWorkspaceRequest =
    | ({ kind: 'team' } & CreateTeamValues)
    | { kind: 'personal'; name: string };

type Reauthentication = {
    currentPassword: string;
    factor?: string;
    code?: string;
};

// A command declares the fields required by its action. Password and factor
// proofs remain transient arguments, never server-state cache entries.
type WorkspaceChangeRequest =
    | { action: 'rename'; name: string }
    | ({ action: 'update_team_profile' } & TeamProfileValues)
    | { action: 'invite'; identifier: string; role: WorkspaceMemberRole }
    | { action: 'change_role'; targetID: string; role: WorkspaceMemberRole }
    | { action: 'revoke_invite' | 'remove_member'; targetID: string }
    | ({ action: 'transfer'; targetID: string } & Reauthentication)
    | { action: 'leave' | 'revoke_team_sessions' }
    | ({ action: 'leave_and_delete'; name: string } & Reauthentication)
    | ({ action: 'delete' } & Reauthentication);

export const workspaceService = {
    // Explicit candidate read before an account is selected. Do not put
    // another account's workspace catalog in the selected-session cache.
    list: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/workspaces', options).then(decodeWorkspaceList),

    createWorkspace: (body: CreateWorkspaceRequest, sessionId: string) =>
        api.session(sessionId).post('/me/workspaces', body)
            .then(decodeCreatedWorkspace),

    workspace: (id: string, sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get(`/me/workspaces/${encodeURIComponent(id)}`, options)
            .then(data => decodeWorkspace(data, id)),

    enterWorkspace: (id: string, sessionId: string) =>
        api.session(sessionId).post(`/me/workspaces/${encodeURIComponent(id)}/access`)
            .then(decodeWorkspaceAccess),

    changeWorkspace: (id: string, body: WorkspaceChangeRequest, sessionId: string) => {
        const { action } = body;
        return api.session(sessionId).post(`/me/workspaces/${encodeURIComponent(id)}`, body)
            .then(data => decodeWorkspaceChange(data, action));
    },

    respondInvitation: (id: string, body: { action: WorkspaceInvitationAction }, sessionId: string) => {
        const { action } = body;
        return api.session(sessionId).post(`/me/workspace-invitations/${encodeURIComponent(id)}`, body)
            .then(data => decodeInvitationResponse(data, action));
    },
};
