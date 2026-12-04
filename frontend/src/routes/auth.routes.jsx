import AuthLayout from '~/layouts/AuthLayout';
import SignInTimeout from '~/views/auth/SignInTimeout';
import SignIn from '~/views/auth/SignIn';
import MFALogin from '~/views/auth/MFALogin';
import ContinueAccount from '~/views/auth/ContinueAccount';
import Profile from '~/views/account/Profile';
import RecoverySent from '~/views/auth/RecoverySent';
import ResetPassword from '~/views/auth/ResetPassword';
import ReturnToSignIn from '~/views/auth/ReturnToSignIn';
import SignUp, { SignUpHeading } from '~/views/auth/SignUp';
import ForgotPassword from '~/views/auth/ForgotPassword';
import RegistrationCode from '~/views/auth/RegistrationCode';
import RegistrationLink from '~/views/auth/RegistrationLink';
import RegistrationVerified from '~/views/auth/RegistrationVerified';
import MailboxChangeEmail from '~/views/account/MailboxChangeEmail';
import MailboxEmailSent from '~/views/account/MailboxEmailSent';
import Loading from '~/views/auth/Loading';
import { PageHeading } from '~/layouts/PageFrame';
import { createRouteGroup } from './compose.jsx';

// Explicit view, layout and visual heading bindings. null means the view owns
// its heading (including team breadcrumbs and the timeout illustration).
export const authRoutes = {
    'sign-in-timeout': { component: SignInTimeout, layout: AuthLayout, heading: null },
    'login': { component: SignIn, layout: AuthLayout, heading: PageHeading },
    'mfa-login': { component: MFALogin, layout: AuthLayout, heading: PageHeading },
    'continue': { component: ContinueAccount, layout: AuthLayout, heading: PageHeading },
    'onboarding': { component: Profile, layout: AuthLayout, heading: PageHeading },
    'email-sent': { component: RecoverySent, layout: AuthLayout, heading: PageHeading },
    'reset-link': { component: ResetPassword, layout: AuthLayout, heading: PageHeading },
    'reset-success': { component: ReturnToSignIn, layout: AuthLayout, heading: PageHeading },
    'register': { component: SignUp, layout: AuthLayout, heading: SignUpHeading },
    'forgot': { component: ForgotPassword, layout: AuthLayout, heading: PageHeading },
    'register-code': { component: RegistrationCode, layout: AuthLayout, heading: PageHeading },
    'register-link': { component: RegistrationLink, layout: AuthLayout, heading: PageHeading },
    'register-verified': { component: RegistrationVerified, layout: AuthLayout, heading: PageHeading },
    'google-linked': { component: ReturnToSignIn, layout: AuthLayout, heading: PageHeading },
    'google-unlinked': { component: ReturnToSignIn, layout: AuthLayout, heading: PageHeading },
    'change-email-authorize': { component: MailboxChangeEmail, layout: AuthLayout, heading: PageHeading },
    'change-email-sent-mailbox': { component: MailboxEmailSent, layout: AuthLayout, heading: PageHeading },
    'change-email-verify': { component: MailboxChangeEmail, layout: AuthLayout, heading: PageHeading },
    'email-changed': { component: ReturnToSignIn, layout: AuthLayout, heading: PageHeading },
    'password-changed': { component: ReturnToSignIn, layout: AuthLayout, heading: PageHeading },
    'loading': { component: Loading, layout: AuthLayout, heading: PageHeading },
};

export default createRouteGroup('auth', authRoutes);
