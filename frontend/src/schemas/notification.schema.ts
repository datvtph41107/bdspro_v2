import { z } from 'zod';
import { decodeSchema } from '../core/http/contract.ts';

const notificationPreferenceSchema = z.object({
    topic: z.string(),
    group: z.string(),
    label: z.string(),
    email: z.boolean(),
    inApp: z.boolean(),
});

export const notificationPreferencesSchema = z.object({
    deliveryAvailable: z.boolean(),
    preferences: z.array(notificationPreferenceSchema),
}).refine(value => new Set(value.preferences.map(item => item.topic)).size === value.preferences.length);

const notificationUpdateSchema = z.object({
    topic: z.string(),
    channel: z.enum(['email', 'inApp']),
    enabled: z.boolean(),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
export type NotificationUpdate = z.infer<typeof notificationUpdateSchema>;

export function decodeNotificationPreferences(data: unknown): NotificationPreferences {
    // Only the declared fields may enter the server-state cache.
    return decodeSchema(data, notificationPreferencesSchema);
}

export function decodeNotificationUpdate(data: unknown, request: unknown): NotificationPreferences {
    const value = decodeNotificationPreferences(data);
    const { topic, channel, enabled } = decodeSchema(request, notificationUpdateSchema);
    if (!value.preferences.some(item => item.topic === topic && item[channel] === enabled)) {
        throw new Error('unexpected_response');
    }
    return value;
}
