import { createContext, useContext } from 'react';

// Importing this declaration module does not load any flow implementation.
// Each hook has one provider owner and one stable capability shape.
export const LoginFlowContext = createContext(null);
export function useLoginFlow() {
    const value = useContext(LoginFlowContext);
    if (!value) throw new Error('Login flow provider missing');
    return value;
}

export const RecoveryFlowContext = createContext(null);
export function useRecoveryFlow() {
    const value = useContext(RecoveryFlowContext);
    if (!value) throw new Error('Recovery flow provider missing');
    return value;
}

export const EmailChangeFlowContext = createContext(null);
export function useEmailChangeFlow() {
    const value = useContext(EmailChangeFlowContext);
    if (!value) throw new Error('Email change flow provider missing');
    return value;
}

export const GoogleFlowContext = createContext(null);
export function useGoogleFlow() {
    const value = useContext(GoogleFlowContext);
    if (!value) throw new Error('Google connection flow provider missing');
    return value;
}
