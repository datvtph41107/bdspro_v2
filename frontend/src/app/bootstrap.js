import { readResetLink, readRegistrationLink, readEmailChangeLink, readEmailChangeAuthorization, readCallback } from '../core/security/auth-links.js';
import { discardLegacy, selectedRecord, selectRecord } from '../core/session/session-store.js';
import { createSessionRuntime } from '../core/session/session.js';
import { sessionService } from '../services/sessionService.js';
import { readPage } from '../routes/history.js';

// Called exactly once at entry; callback credentials are consumed before React mounts.
export function bootstrap() {
  const initialResetLink = readResetLink();
  const initialRegistrationLink = readRegistrationLink();
  const initialEmailChangeLink = readEmailChangeLink();
  const initialEmailChangeAuthorization = readEmailChangeAuthorization();
  const legacyDiscarded = discardLegacy();
  const initialCallback = readCallback();
  if (initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
      initialEmailChangeAuthorization || initialCallback?.intent === 'login') selectRecord(null);
  return Object.freeze({
    initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord: selectedRecord(), requestedPage: readPage(),
    sessionRuntime: createSessionRuntime({ readSession: sessionService.session, sendActivity: sessionService.activity }),
  });
}
