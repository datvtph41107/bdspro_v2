import { api } from '../core/http/api.js';
import { decodeNotificationPreferences } from './contracts/notification.contract.js';

export const notificationService = {
  preferences: sessionId => api.session(sessionId).get('/me/notification-preferences').then(decodeNotificationPreferences),
  update: (body,sessionId) => api.session(sessionId).put('/me/notification-preferences',body).then(decodeNotificationPreferences),
};
