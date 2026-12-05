import { routePublic, routePrivate } from '../config/routes.config.js';
import type { consumeAuthProofs } from '../core/security/authLinks.ts';
import type { SessionRecord } from '../core/session/sessionStorage.ts';

type StartupSelection = ReturnType<typeof consumeAuthProofs> & {
    initialRecord: SessionRecord | null;
    requestedPage: string | null;
};

// Startup route selection. No browser I/O, React state or authentication decisions.
// Proof routes precede remembered candidates; protected routes require server validation.
export function resolveInitialPage(runtime: StartupSelection, hasCandidates: boolean, protectedPages: readonly string[]): string {
  const { initialEmailChangeAuthorization, initialEmailChangeLink, initialRegistrationLink,
    initialResetLink, initialCallback, initialRecord, requestedPage } = runtime;
  if (initialEmailChangeAuthorization) return routePublic.emailChangeAuthorize.id;
  if (initialEmailChangeLink) return routePublic.emailChangeVerify.id;
  if (initialRegistrationLink) return routePublic.registrationLink.id;
  if (initialResetLink) return routePublic.resetPassword.id;
  if (initialCallback?.intent === 'link' && initialRecord) return routePrivate.googleLink.id;
  if (initialCallback?.from === 'register') return routePublic.signUp.id;
  if (initialCallback?.intent === 'login') return routePublic.signIn.id;
  if (initialRecord) return routePublic.loading.id;
  if (requestedPage === routePublic.continueAccount.id) return hasCandidates ? routePublic.continueAccount.id : routePublic.signIn.id;
  if (requestedPage && !protectedPages.includes(requestedPage)) return requestedPage;
  return hasCandidates ? routePublic.continueAccount.id : routePublic.signIn.id;
}
