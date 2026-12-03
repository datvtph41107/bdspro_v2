import { mfaService } from '../services/mfaService.js';
import { useScopedRead } from './useScopedRead.js';

// Fresh status per mounted consumer/session/action; never a permission grant.
export function useMFAStatus({sessionId,enabled=true,scopeKey='',onInvalidSession}) {
  const read = useScopedRead({
    scopeKey:enabled && sessionId ? JSON.stringify([sessionId,scopeKey]) : null,
    read:({signal})=>mfaService.mfaStatus(sessionId,{signal}),
    onInvalidSession,
  });
  return {security:read.data,securityError:Boolean(read.failure),retry:read.refresh};
}
