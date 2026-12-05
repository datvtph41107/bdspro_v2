import { z } from 'zod';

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

export function decodeNotificationPreferences(data: unknown): NotificationPreferences {
    const result = notificationPreferencesSchema.safeParse(data);
    if (!result.success) throw new Error('unexpected_response');
    // Only the declared fields may enter the server-state cache.
    return result.data;
}

export function decodeNotificationUpdate(data: unknown, request: unknown): NotificationPreferences {
    const value = decodeNotificationPreferences(data);
    const input = notificationUpdateSchema.safeParse(request);
    if (!input.success) throw new Error('unexpected_response');
    const { topic, channel, enabled } = input.data;
    if (!value.preferences.some(item => item.topic === topic && item[channel] === enabled)) {
        throw new Error('unexpected_response');
    }
    return value;
}
