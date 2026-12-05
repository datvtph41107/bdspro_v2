import { api } from '../core/http/api.ts';
import { decodeNotificationUpdate } from '../schemas/notification.schema.ts';
import type { NotificationUpdate } from '../schemas/notification.schema.ts';

export const notificationService = {
    update: (body: NotificationUpdate, sessionId: string) => {
        const { topic, channel, enabled } = body;
        const request = { topic, channel, enabled };
        return api.session(sessionId).put('/me/notification-preferences', request)
            .then(data => decodeNotificationUpdate(data, request));
    },
};
