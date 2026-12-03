import AuthLayout from '~/layouts/AuthLayout';
import SignInTimeout from '~/views/auth/SignInTimeout';
import SignIn from '~/views/auth/SignIn';
import MFALogin from '~/views/auth/MFALogin';
import ContinueAccount from '~/views/auth/ContinueAccount';
import Profile from '~/views/account/Profile';
import RecoverySent from '~/views/auth/RecoverySent';
import ResetPassword from '~/views/auth/ResetPassword';
import ReturnToSignIn from '~/views/auth/ReturnToSignIn';
import SignUp from '~/views/auth/SignUp';
import ForgotPassword from '~/views/auth/ForgotPassword';
import RegistrationCode from '~/views/auth/RegistrationCode';
import RegistrationLink from '~/views/auth/RegistrationLink';
import RegistrationVerified from '~/views/auth/RegistrationVerified';
import MailboxChangeEmail from '~/views/account/MailboxChangeEmail';
import MailboxEmailSent from '~/views/account/MailboxEmailSent';
import Loading from '~/views/auth/Loading';
import { createRouteGroup } from './compose.jsx';

// Component bindings only. Route policies and paths have one independent owner.
export const authRoutes = {
    'sign-in-timeout': { component: SignInTimeout, layout: AuthLayout },
    'login': { component: SignIn, layout: AuthLayout },
    'mfa-login': { component: MFALogin, layout: AuthLayout },
    'continue': { component: ContinueAccount, layout: AuthLayout },
    'onboarding': { component: Profile, layout: AuthLayout },
    'email-sent': { component: RecoverySent, layout: AuthLayout },
    'reset-link': { component: ResetPassword, layout: AuthLayout },
    'reset-success': { component: ReturnToSignIn, layout: AuthLayout },
    'register': { component: SignUp, layout: AuthLayout },
    'forgot': { component: ForgotPassword, layout: AuthLayout },
    'register-code': { component: RegistrationCode, layout: AuthLayout },
    'register-link': { component: RegistrationLink, layout: AuthLayout },
    'register-verified': { component: RegistrationVerified, layout: AuthLayout },
    'google-linked': { component: ReturnToSignIn, layout: AuthLayout },
    'google-unlinked': { component: ReturnToSignIn, layout: AuthLayout },
    'change-email-authorize': { component: MailboxChangeEmail, layout: AuthLayout },
    'change-email-sent-mailbox': { component: MailboxEmailSent, layout: AuthLayout },
    'change-email-verify': { component: MailboxChangeEmail, layout: AuthLayout },
    'email-changed': { component: ReturnToSignIn, layout: AuthLayout },
    'password-changed': { component: ReturnToSignIn, layout: AuthLayout },
    'loading': { component: Loading, layout: AuthLayout },
};

export default createRouteGroup('auth', authRoutes);
