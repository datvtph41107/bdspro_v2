import { routePublic, routePrivate } from '../../config/routes.config.ts';
// Only errors that identify an editable field for the exact operation.
// Credential rejection, proof expiry, throttling and transport errors stay
// at form/application level. Never infer a field from an arbitrary status.
const passwordFields = Object.freeze({
  invalid_new_password:'password',
  password_blocked:'password',
});
const registration = Object.freeze({
  email_already_exists:'email',
  invalid_username:'username',
  username_already_exists:'username',
  ...passwordFields,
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
  register: {pages:[routePublic.signUp.id], fields:registration},
  'reset-password': {pages:[routePublic.resetPassword.id], fields:passwordFields},
  'change-password': {pages:[routePrivate.changePassword.id], fields:passwordFields},
  'save-editable-username': {pages:[routePrivate.profile.id], fields:profileUsername},
  'change-email': {pages:[routePrivate.changeEmail.id], fields:emailChange},
});

export const emptyServerErrors = Object.freeze({});

export function serverFieldIssue(scope, page, code) {
  const operation = Object.hasOwn(operations,scope?.intent) ? operations[scope.intent] : null;
  if (!operation || scope.page !== page || !operation.pages.includes(page) ||
      !Object.hasOwn(operation.fields,code)) return null;
  return {scope,field:operation.fields[code],code};
}
