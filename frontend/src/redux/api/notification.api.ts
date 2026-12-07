import { notificationPreferencesSchema } from '~/schemas/notification.schema.ts';
import type { NotificationPreferences } from '~/schemas/notification.schema.ts';
import { baseApi } from './baseApi.ts';

import type { SessionQuery } from './baseApi.ts';

export const notificationApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getNotificationPreferences: builder.query<NotificationPreferences, SessionQuery>({
            keepUnusedDataFor: 60,
            providesTags: (_result, _error, { sessionId }) => [{ type: 'NotificationPreferences', id: sessionId }],
            query: ({ sessionId }) => ({
                url: '/me/notification-preferences',
                sessionId,
            }),
            responseSchema: notificationPreferencesSchema,
        }),
    }),
});

export const { useGetNotificationPreferencesQuery } = notificationApi;
