import { ContinueAccountRoute, EmailChangeAuthorizeRoute, EmailChangeVerifyRoute, RegistrationLinkRoute, ResetPasswordRoute, GoogleLinkRoute, SignUpRoute, SignInRoute, LoadingRoute } from '../routes/pages.js';
// Startup navigation policy. No browser I/O, React state or authentication decisions.
// Proof routes precede remembered candidates; protected routes require server validation.
export function resolveInitialPage(runtime, hasCandidates, protectedPages) {
  const { initialEmailChangeAuthorization, initialEmailChangeLink, initialRegistrationLink,
    initialResetLink, initialCallback, initialRecord, requestedPage } = runtime;
  if (initialEmailChangeAuthorization) return EmailChangeAuthorizeRoute.id;
  if (initialEmailChangeLink) return EmailChangeVerifyRoute.id;
  if (initialRegistrationLink) return RegistrationLinkRoute.id;
  if (initialResetLink) return ResetPasswordRoute.id;
  if (initialCallback?.intent === 'link' && initialRecord) return GoogleLinkRoute.id;
  if (initialCallback?.from === 'register') return SignUpRoute.id;
  if (initialCallback?.intent === 'login') return SignInRoute.id;
  if (initialRecord) return LoadingRoute.id;
  if (requestedPage === ContinueAccountRoute.id) return hasCandidates ? ContinueAccountRoute.id : SignInRoute.id;
  if (requestedPage && !protectedPages.includes(requestedPage)) return requestedPage;
  return hasCandidates ? ContinueAccountRoute.id : SignInRoute.id;
}
