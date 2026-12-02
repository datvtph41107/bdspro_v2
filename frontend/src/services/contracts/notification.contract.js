import { decode } from '../../core/http/contract.js';

export function decodeNotificationPreferences(data) {
  return decode(data, value => typeof value?.deliveryAvailable==='boolean' &&
    Array.isArray(value.preferences) && value.preferences.every(item=>
      typeof item?.topic==='string'&&typeof item.group==='string'&&typeof item.label==='string'&&
      typeof item.email==='boolean'&&typeof item.inApp==='boolean') &&
    new Set(value.preferences.map(item=>item.topic)).size===value.preferences.length);
}
