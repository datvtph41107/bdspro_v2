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
const operations = Object.freeze({
  register: {page:'register', fields:registration},
  'reset-password': {page:'reset-link', fields:passwordReset},
});

export const emptyServerErrors = Object.freeze({});

export function serverFieldIssue(scope, page, code) {
  const operation = Object.hasOwn(operations,scope?.intent) ? operations[scope.intent] : null;
  if (!operation || scope.page !== page || page !== operation.page ||
      !Object.hasOwn(operation.fields,code)) return null;
  return {scope,field:operation.fields[code],code};
}
