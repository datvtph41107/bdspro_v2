import { discardLegacy, records, selectedRecord, selectRecord } from '../core/session/sessionStorage.ts';
import { createSessionRuntime } from '../core/session/sessionRuntime.ts';
import { readRoute } from '../routes/location.ts';
import { resolveInitialPage } from './initialPage.ts';
import type { consumeAuthProofs } from '../core/security/authLinks.ts';
import { protectedPages, routePublic } from '../config/routes.config.ts';

// main.tsx consumes callback credentials before loading application modules.
// Bootstrap receives the already-consumed proofs; it never reads callback URLs.
export function bootstrap(proofs: ReturnType<typeof consumeAuthProofs>) {
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink,
    initialEmailChangeAuthorization, initialCallback } = proofs;
  const legacyDiscarded = discardLegacy();
  if (initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
      initialEmailChangeAuthorization || initialCallback?.intent === 'login') selectRecord(null);
  const requestedRoute = readRoute();
  // Explicit account selection routes release only this tab's selection.
  // Preserve callback/proof precedence and the remembered session registry.
  if (!initialCallback && (requestedRoute.page === routePublic.signIn.id ||
      requestedRoute.page === routePublic.continueAccount.id)) selectRecord(null);
  // An independent tab has no selection, but shares the candidate registry
  // and credential cookies. Only resume an unambiguous private deep link.
  // A candidate is not authenticated until the existing profile restore succeeds.
  const candidates = records();
  const hasProof = Boolean(initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
    initialEmailChangeAuthorization || initialCallback);
  let initialRecord = selectedRecord();
  if (!initialRecord && !hasProof && requestedRoute.page !== null &&
      protectedPages.includes(requestedRoute.page) && candidates.length === 1) {
    initialRecord = candidates[0];
    selectRecord(initialRecord);
  }
  const runtime = {
    initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord,
    requestedPage: requestedRoute.page ?? null, requestedTeamId: requestedRoute.teamId ?? null,
    sessionRuntime: createSessionRuntime({
      readSession: async id => (await import('../services/sessionService.ts')).sessionService.session(id),
      readProfile: async (id, options) => (await import('../services/accountService.ts')).accountService.restoreProfile(id, options),
      sendActivity: async (id, current) => {
        const { sessionService } = await import('../services/sessionService.ts');
        if (current()) await sessionService.activity(id);
      },
    }),
  };
  const hasCandidates = !runtime.initialRecord && candidates.length > 0;
  return Object.freeze({ ...runtime, initialPage: resolveInitialPage(runtime, hasCandidates, protectedPages) });
}

export type AppRuntime = ReturnType<typeof bootstrap>;
