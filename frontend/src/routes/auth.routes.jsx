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
import { SignInTimeoutRoute, SignInRoute, MFALoginRoute, ContinueAccountRoute, OnboardingRoute, RecoverySentRoute, ResetPasswordRoute, ResetSuccessRoute, SignUpRoute, ForgotPasswordRoute, RegistrationCodeRoute, RegistrationLinkRoute, RegistrationVerifiedRoute, GoogleLinkedRoute, GoogleUnlinkedRoute, EmailChangeAuthorizeRoute, EmailChangeSentMailboxRoute, EmailChangeVerifyRoute, EmailChangedRoute, PasswordChangedRoute, LoadingRoute } from './auth.policy.js';
import { RouteGroup } from './constants.js';
import { createRouteGroup } from './compose.jsx';

// Explicit view and visual heading bindings; layout belongs to the group. null means the view owns
// its heading (including team breadcrumbs and the timeout illustration).
export const authRoutes = {
    [SignInTimeoutRoute.id]: { component: SignInTimeout, heading: null },
    [SignInRoute.id]: { component: SignIn, heading: PageHeading },
    [MFALoginRoute.id]: { component: MFALogin, heading: PageHeading },
    [ContinueAccountRoute.id]: { component: ContinueAccount, heading: PageHeading },
    [OnboardingRoute.id]: { component: Profile, heading: PageHeading },
    [RecoverySentRoute.id]: { component: RecoverySent, heading: PageHeading },
    [ResetPasswordRoute.id]: { component: ResetPassword, heading: PageHeading },
    [ResetSuccessRoute.id]: { component: ReturnToSignIn, heading: PageHeading },
    [SignUpRoute.id]: { component: SignUp, heading: SignUpHeading },
    [ForgotPasswordRoute.id]: { component: ForgotPassword, heading: PageHeading },
    [RegistrationCodeRoute.id]: { component: RegistrationCode, heading: PageHeading },
    [RegistrationLinkRoute.id]: { component: RegistrationLink, heading: PageHeading },
    [RegistrationVerifiedRoute.id]: { component: RegistrationVerified, heading: PageHeading },
    [GoogleLinkedRoute.id]: { component: ReturnToSignIn, heading: PageHeading },
    [GoogleUnlinkedRoute.id]: { component: ReturnToSignIn, heading: PageHeading },
    [EmailChangeAuthorizeRoute.id]: { component: MailboxChangeEmail, heading: PageHeading },
    [EmailChangeSentMailboxRoute.id]: { component: MailboxEmailSent, heading: PageHeading },
    [EmailChangeVerifyRoute.id]: { component: MailboxChangeEmail, heading: PageHeading },
    [EmailChangedRoute.id]: { component: ReturnToSignIn, heading: PageHeading },
    [PasswordChangedRoute.id]: { component: ReturnToSignIn, heading: PageHeading },
    [LoadingRoute.id]: { component: Loading, heading: PageHeading },
};

export default createRouteGroup(RouteGroup.Auth, AuthLayout, authRoutes);
