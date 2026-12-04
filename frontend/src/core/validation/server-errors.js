import { SignUpRoute, ResetPasswordRoute, OnboardingRoute, ProfileRoute, ChangeEmailRoute } from '../../routes/pages.js';
// Only errors that identify an editable field for the exact operation.
// Credential rejection, proof expiry, throttling and transport errors stay
// at form/application level. Never infer a field from an arbitrary status.
const registration = Object.freeze({
  email_already_exists:'email',
  invalid_username:'username',
  username_already_exists:'username',
  invalid_new_password:'password',
  password_blocked:'password',
});
const passwordReset = Object.freeze({
  invalid_new_password:'password',
  password_blocked:'password',
});
const profileUsername = Object.freeze({
  invalid_username:'username',
  username_already_exists:'username',
});
const emailChange = Object.freeze({
  email_belongs_to_another_account:'newEmail',
  email_unchanged:'newEmail',
});
const operations = Object.freeze({
  register: {pages:[SignUpRoute.id], fields:registration},
  'reset-password': {pages:[ResetPasswordRoute.id], fields:passwordReset},
  'save-editable-username': {pages:[OnboardingRoute.id,ProfileRoute.id], fields:profileUsername},
  'change-email': {pages:[ChangeEmailRoute.id], fields:emailChange},
});

export const emptyServerErrors = Object.freeze({});

export function serverFieldIssue(scope, page, code) {
  const operation = Object.hasOwn(operations,scope?.intent) ? operations[scope.intent] : null;
  if (!operation || scope.page !== page || !operation.pages.includes(page) ||
      !Object.hasOwn(operation.fields,code)) return null;
  return {scope,field:operation.fields[code],code};
}
