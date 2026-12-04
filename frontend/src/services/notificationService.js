import { api } from '../core/http/api.js';
import { decodeNotificationPreferences, decodeNotificationUpdate } from './contracts/notification.contract.js';

export const notificationService = {
  preferences: (sessionId,options) => api.session(sessionId).get('/me/notification-preferences',options).then(decodeNotificationPreferences),
  update: (body,sessionId) => {
    const { topic, channel, enabled } = body;
    const request = { topic, channel, enabled };
    return api.session(sessionId).put('/me/notification-preferences', request)
      .then(data => decodeNotificationUpdate(data, request));
  },
};
