import { useSyncExternalStore } from 'react';
import { getPreferences,subscribePreferences } from './store.js';
export function usePreferences(){return useSyncExternalStore(subscribePreferences,getPreferences,getPreferences)}
