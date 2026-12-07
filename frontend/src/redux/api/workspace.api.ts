import { baseApi, queryError } from './baseApi.ts';
import type { SessionQuery } from './baseApi.ts';
import { decodeWorkspaceList } from '~/schemas/workspace.schema.ts';
import type { WorkspaceList } from '~/schemas/workspace.schema.ts';

// Membership/invitation display only. Team detail and grant issuance are
// explicit operations; a successful list never authorizes a team command.
export const workspaceApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getWorkspaces: builder.query<WorkspaceList, SessionQuery>({
            keepUnusedDataFor: 60,
            providesTags: (_result, _error, { sessionId }) => [{ type: 'Workspaces', id: sessionId }],
            async queryFn({ sessionId }, _api, _options, baseQuery) {
                const result = await baseQuery({ sessionId, url: '/me/workspaces' });
                if (result.error !== undefined) return { error: result.error };
                try {
                    return { data: decodeWorkspaceList(result.data) };
                } catch (error) {
                    return { error: queryError(error) };
                }
            },
        }),
    }),
});

export const { useGetWorkspacesQuery } = workspaceApi;
