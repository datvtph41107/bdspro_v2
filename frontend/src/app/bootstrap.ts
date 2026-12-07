import { discardLegacy, records, selectedRecord, selectRecord } from '../core/session/sessionStorage.ts';
import { rememberedAccounts } from '../core/session/rememberedAccounts.ts';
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
  // A browser URL is not an account-switch or sign-out command.
  // Independent tabs share candidates and cookies, not their selection.
  // Restore an unambiguous candidate before admitting ordinary startup routes.
  const candidates = records();
  const remembered = rememberedAccounts();
  const hasProof = Boolean(initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
    initialEmailChangeAuthorization || initialCallback);
  let initialRecord = selectedRecord();
  const requestedAuthForm = requestedRoute.page === routePublic.signIn.id || requestedRoute.page === routePublic.signUp.id;
  if (!initialRecord && !hasProof && !requestedAuthForm && requestedRoute.page !== routePublic.continueAccount.id && candidates.length === 1 &&
      !remembered.some(account => account.id ? account.id !== candidates[0].user.id : account.email !== candidates[0].user.email)) {
    initialRecord = candidates[0];
    selectRecord(initialRecord);
  }
  const requestedPage = requestedRoute.page ?? null;
  const hasCandidates = !initialRecord && (candidates.length > 0 || remembered.length > 0);
  const initialPage = resolveInitialPage({ ...proofs, initialRecord, requestedPage }, hasCandidates, protectedPages);
  // The verification owner releases this one startup reference on feature
  // adoption or cancellation. The durable runtime retains only metadata.
  const startupProofs: { current: ReturnType<typeof consumeAuthProofs> | null } = { current: proofs };
  const runtime = {
    startupProofs,
    hasStartupProof: hasProof,
    initialEmail: initialRegistrationLink?.email || initialResetLink?.email || '',
    initialStaySignedIn: initialCallback?.from === 'register',
    initialCallbackError: initialCallback?.error,
    initialCallbackIntent: initialCallback?.intent,
    legacyDiscarded, initialRecord, initialPage,
    requestedPage, requestedTeamId: requestedRoute.teamId ?? null,
    sessionRuntime: createSessionRuntime({
      discoverSessions: async () => (await import('../services/sessionService.ts')).sessionService.browserSessions(),
      readSession: async id => (await import('../services/sessionService.ts')).sessionService.session(id),
      readProfile: async (id, options) => (await import('../services/accountService.ts')).accountService.restoreProfile(id, options),
      sendActivity: async (id, current) => {
        const { sessionService } = await import('../services/sessionService.ts');
        if (current()) await sessionService.activity(id);
      },
    }),
  };
  return Object.freeze(runtime);
}

export type AppRuntime = ReturnType<typeof bootstrap>;
