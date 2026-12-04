import { RouteAccess, FlowKind } from './constants.js';
import { ChangeEmailSentRoute } from './workspace.policy.js';

// Named definitions own identity and policy; registry is derived below.

export const SignInTimeoutRoute = Object.freeze({
    id: 'sign-in-timeout',
    compact: true,
    compactFrame: true,
    access: RouteAccess.Guest,
});

export const SignInRoute = Object.freeze({
    id: 'login',
    inspectCandidates: true,
    flow: FlowKind.Login,
    compact: true,
    compactFrame: true,
    path: '/sign-in',
    access: RouteAccess.Guest,
});

export const MFALoginRoute = Object.freeze({
    id: 'mfa-login',
    flow: FlowKind.Login,
    compact: true,
    access: RouteAccess.Public,
});

export const ContinueAccountRoute = Object.freeze({
    id: 'continue',
    inspectCandidates: true,
    compact: true,
    compactFrame: true,
    path: '/continue',
    access: RouteAccess.Guest,
});

export const OnboardingRoute = Object.freeze({
    id: 'onboarding',
    activity: true,
    access: RouteAccess.Session,
});

export const RecoverySentRoute = Object.freeze({
    id: 'email-sent',
    preserveProofOnSessionChange: true,
    flow: FlowKind.Recovery,
    compact: true,
    access: RouteAccess.Public,
});

export const ResetPasswordRoute = Object.freeze({
    id: 'reset-link',
    preserveProofOnSessionChange: true,
    flow: FlowKind.Recovery,
    compact: true,
    access: RouteAccess.Public,
});

export const ResetSuccessRoute = Object.freeze({
    id: 'reset-success',
    preserveProofOnSessionChange: true,
    compact: true,
    access: RouteAccess.Public,
});

export const SignUpRoute = Object.freeze({
    id: 'register',
    signupIntro: true,
    flow: FlowKind.Login,
    compact: true,
    path: '/sign-up',
    access: RouteAccess.Guest,
});

export const ForgotPasswordRoute = Object.freeze({
    id: 'forgot',
    preserveProofOnSessionChange: true,
    flow: FlowKind.Recovery,
    compact: true,
    path: '/forgot-password',
    access: RouteAccess.Public,
});

export const RegistrationCodeRoute = Object.freeze({
    id: 'register-code',
    preserveProofOnSessionChange: true,
    flow: FlowKind.Login,
    access: RouteAccess.Public,
});

export const RegistrationLinkRoute = Object.freeze({
    id: 'register-link',
    preserveProofOnSessionChange: true,
    flow: FlowKind.Login,
    access: RouteAccess.Public,
});

export const RegistrationVerifiedRoute = Object.freeze({
    id: 'register-verified',
    preserveProofOnSessionChange: true,
    flow: FlowKind.Login,
    access: RouteAccess.Public,
});

export const GoogleLinkedRoute = Object.freeze({
    id: 'google-linked',
    access: RouteAccess.Public,
});

export const GoogleUnlinkedRoute = Object.freeze({
    id: 'google-unlinked',
    access: RouteAccess.Public,
});

export const EmailChangeAuthorizeRoute = Object.freeze({
    id: 'change-email-authorize',
    flow: FlowKind.Email,
    access: RouteAccess.Public,
});

export const EmailChangeSentMailboxRoute = Object.freeze({
    id: 'change-email-sent-mailbox',
    flow: FlowKind.Email,
    copyFrom: ChangeEmailSentRoute.id,
    access: RouteAccess.Public,
});

export const EmailChangeVerifyRoute = Object.freeze({
    id: 'change-email-verify',
    flow: FlowKind.Email,
    access: RouteAccess.Public,
});

export const EmailChangedRoute = Object.freeze({
    id: 'email-changed',
    access: RouteAccess.Public,
});

export const PasswordChangedRoute = Object.freeze({
    id: 'password-changed',
    access: RouteAccess.Public,
});

export const LoadingRoute = Object.freeze({
    id: 'loading',
    compactFrame: true,
    access: RouteAccess.Public,
});

export const authPages = Object.freeze(Object.fromEntries([
    SignInTimeoutRoute,
    SignInRoute,
    MFALoginRoute,
    ContinueAccountRoute,
    OnboardingRoute,
    RecoverySentRoute,
    ResetPasswordRoute,
    ResetSuccessRoute,
    SignUpRoute,
    ForgotPasswordRoute,
    RegistrationCodeRoute,
    RegistrationLinkRoute,
    RegistrationVerifiedRoute,
    GoogleLinkedRoute,
    GoogleUnlinkedRoute,
    EmailChangeAuthorizeRoute,
    EmailChangeSentMailboxRoute,
    EmailChangeVerifyRoute,
    EmailChangedRoute,
    PasswordChangedRoute,
    LoadingRoute,
].map(route => [route.id, route])));
