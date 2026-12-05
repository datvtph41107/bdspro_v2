import { notificationPreferencesSchema } from '~/schemas/notification.schema.ts';
import type { NotificationPreferences } from '~/schemas/notification.schema.ts';
import { baseApi } from './baseApi.ts';

type NotificationQuery = {
    sessionId: string;
    scopeKey: string;
};

export const notificationApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getNotificationPreferences: builder.query<NotificationPreferences, NotificationQuery>({
            query: ({ sessionId }) => ({
                url: '/me/notification-preferences',
                sessionId,
            }),
            responseSchema: notificationPreferencesSchema,
        }),
    }),
});

export const { useGetNotificationPreferencesQuery } = notificationApi;
