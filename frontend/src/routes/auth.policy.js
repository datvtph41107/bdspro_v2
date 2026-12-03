// Authentication and transient identity flows.
export const authPages = {
  'sign-in-timeout': {
    compact: true,
    compactFrame: true,
    heading: false,
    access: 'guest',
  },
  'login': {
    inspectCandidates: true,
    flow: 'login',
    compact: true,
    compactFrame: true,
    path: '/sign-in',
    access: 'guest',
  },
  'mfa-login': {
    flow: 'login',
    compact: true,
    access: 'public',
  },
  'continue': {
    inspectCandidates: true,
    compact: true,
    compactFrame: true,
    path: '/continue',
    access: 'guest',
  },
  'onboarding': {
    activity: true,
    access: 'session',
  },
  'email-sent': {
    preserveProofOnSessionChange: true,
    flow: 'recovery',
    compact: true,
    access: 'public',
  },
  'reset-link': {
    preserveProofOnSessionChange: true,
    flow: 'recovery',
    compact: true,
    access: 'public',
  },
  'reset-success': {
    preserveProofOnSessionChange: true,
    compact: true,
    access: 'public',
  },
  'register': {
    signupIntro: true,
    flow: 'login',
    compact: true,
    path: '/sign-up',
    access: 'guest',
  },
  'forgot': {
    preserveProofOnSessionChange: true,
    flow: 'recovery',
    compact: true,
    path: '/forgot-password',
    access: 'public',
  },
  'register-code': {
    preserveProofOnSessionChange: true,
    flow: 'login',
    access: 'public',
  },
  'register-link': {
    preserveProofOnSessionChange: true,
    flow: 'login',
    access: 'public',
  },
  'register-verified': {
    preserveProofOnSessionChange: true,
    flow: 'login',
    access: 'public',
  },
  'google-linked': {
    access: 'public',
  },
  'google-unlinked': {
    access: 'public',
  },
  'change-email-authorize': {
    flow: 'email',
    access: 'public',
  },
  'change-email-sent-mailbox': {
    flow: 'email',
    copyFrom: 'change-email-sent',
    access: 'public',
  },
  'change-email-verify': {
    flow: 'email',
    access: 'public',
  },
  'email-changed': {
    access: 'public',
  },
  'password-changed': {
    access: 'public',
  },
  'loading': {
    compactFrame: true,
    access: 'public',
  },
};
