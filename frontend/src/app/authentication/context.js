import { createContext, useContext } from 'react';

// Importing this declaration module does not load any authentication implementation.
// Each hook has one provider owner and one explicit context contract.
export const AuthenticationContext = createContext(null);
export function useAuthentication() {
    const value = useContext(AuthenticationContext);
    if (!value) throw new Error('Authentication provider missing');
    return value;
}

export const PasswordResetContext = createContext(null);
export function usePasswordReset() {
    const value = useContext(PasswordResetContext);
    if (!value) throw new Error('Password reset provider missing');
    return value;
}

export const EmailVerificationContext = createContext(null);
export function useEmailVerification() {
    const value = useContext(EmailVerificationContext);
    if (!value) throw new Error('Email verification provider missing');
    return value;
}

export const GoogleAccountContext = createContext(null);
export function useGoogleAccount() {
    const value = useContext(GoogleAccountContext);
    if (!value) throw new Error('Google account provider missing');
    return value;
}
