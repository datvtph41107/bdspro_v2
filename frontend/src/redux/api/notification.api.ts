import { api } from '~/core/http/api.js';
import { decodeNotificationPreferences } from '~/schemas/notification.schema.ts';
import type { NotificationPreferences } from '~/schemas/notification.schema.ts';
import { baseApi, queryError } from './baseApi.ts';

type NotificationQuery = {
    sessionId: string;
    scopeKey: string;
};

export const notificationApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getNotificationPreferences: builder.query<NotificationPreferences, NotificationQuery>({
            async queryFn({ sessionId }, { signal }) {
                try {
                    const data: unknown = await api.session(sessionId).get(
                        '/me/notification-preferences',
                        { signal },
                    );
                    return { data: decodeNotificationPreferences(data) };
                } catch (error) {
                    return { error: queryError(error) };
                }
            },
        }),
    }),
});

export const { useGetNotificationPreferencesQuery } = notificationApi;
