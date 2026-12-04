import React from 'react';
import AuthLayout from '~/layouts/AuthLayout';
import SignInTimeout from '~/views/auth/SignInTimeout';
import SignIn from '~/views/auth/SignIn';
import MFALogin from '~/views/auth/MFALogin';
import ContinueAccount from '~/views/auth/ContinueAccount';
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
import { routePublic } from '~/config/routes.config.js';
import { RouteCollection } from '~/config/route.constants.js';
import { PageHeading } from '~/layouts/PageFrame';
import { createRoutes, RouteRenderer } from './compose.jsx';

/** @type {import('./compose.jsx').RouteBinding[]} */
export const publicRoutes = [
    // Sign-in and account selection
    {
        id: routePublic.signIn.id,
        path: routePublic.signIn.renderPath,
        component: SignIn,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.continueAccount.id,
        path: routePublic.continueAccount.renderPath,
        component: ContinueAccount,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.mfaLogin.id,
        path: routePublic.mfaLogin.renderPath,
        component: MFALogin,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.signInTimeout.id,
        path: routePublic.signInTimeout.renderPath,
        component: SignInTimeout,
        layout: AuthLayout,
        heading: null,
    },

    // Registration
    {
        id: routePublic.signUp.id,
        path: routePublic.signUp.renderPath,
        component: SignUp,
        layout: AuthLayout,
        heading: SignUpHeading,
    },
    {
        id: routePublic.registrationCode.id,
        path: routePublic.registrationCode.renderPath,
        component: RegistrationCode,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.registrationLink.id,
        path: routePublic.registrationLink.renderPath,
        component: RegistrationLink,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.registrationVerified.id,
        path: routePublic.registrationVerified.renderPath,
        component: RegistrationVerified,
        layout: AuthLayout,
        heading: PageHeading,
    },

    // Password recovery
    {
        id: routePublic.forgotPassword.id,
        path: routePublic.forgotPassword.renderPath,
        component: ForgotPassword,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.recoverySent.id,
        path: routePublic.recoverySent.renderPath,
        component: RecoverySent,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.resetPassword.id,
        path: routePublic.resetPassword.renderPath,
        component: ResetPassword,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.resetSuccess.id,
        path: routePublic.resetSuccess.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
        heading: PageHeading,
    },

    // Mailbox verification
    {
        id: routePublic.emailChangeAuthorize.id,
        path: routePublic.emailChangeAuthorize.renderPath,
        component: MailboxChangeEmail,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.emailChangeSentMailbox.id,
        path: routePublic.emailChangeSentMailbox.renderPath,
        component: MailboxEmailSent,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.emailChangeVerify.id,
        path: routePublic.emailChangeVerify.renderPath,
        component: MailboxChangeEmail,
        layout: AuthLayout,
        heading: PageHeading,
    },

    // Identity change confirmations
    {
        id: routePublic.googleLinked.id,
        path: routePublic.googleLinked.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.googleUnlinked.id,
        path: routePublic.googleUnlinked.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.emailChanged.id,
        path: routePublic.emailChanged.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
        heading: PageHeading,
    },
    {
        id: routePublic.passwordChanged.id,
        path: routePublic.passwordChanged.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
        heading: PageHeading,
    },

    // Startup / session restoration
    {
        id: routePublic.loading.id,
        path: routePublic.loading.renderPath,
        component: Loading,
        layout: AuthLayout,
        heading: PageHeading,
    },
];

const routes = createRoutes(publicRoutes, RouteCollection.Public);

export default function PublicRoutes() {
    return <RouteRenderer routes={routes} />;
}
