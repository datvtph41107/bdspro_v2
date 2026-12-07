import { baseApi } from './baseApi.ts';
import type { SessionQuery } from './baseApi.ts';
import { workspaceListSchema } from '~/schemas/workspace.schema.ts';
import type { WorkspaceList } from '~/schemas/workspace.schema.ts';

// Membership/invitation display only. Team detail and grant issuance are
// explicit operations; a successful list never authorizes a team command.
export const workspaceApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getWorkspaces: builder.query<WorkspaceList, SessionQuery>({
            keepUnusedDataFor: 60,
            providesTags: (_result, _error, { sessionId }) => [{ type: 'Workspaces', id: sessionId }],
            query: ({ sessionId }) => ({ sessionId, url: '/me/workspaces' }),
            responseSchema: workspaceListSchema,
        }),
    }),
});

export const { useGetWorkspacesQuery } = workspaceApi;
