import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialPage } from './app/initial-page.js';
const protectedPages=['account','team-profile'];
test('startup resolves proofs before session candidates and never restores protected pages directly',()=>{
  const initialRecord={id:'42'};
  const cases=[
    [{initialEmailChangeAuthorization:{},initialResetLink:{},initialRecord},true,'change-email-authorize'],
    [{initialEmailChangeLink:{},initialRecord},true,'change-email-verify'],
    [{initialRegistrationLink:{},initialRecord},true,'register-link'],
    [{initialResetLink:{},initialRecord},true,'reset-link'],
    [{initialCallback:{intent:'link'},initialRecord},true,'google-link'],
    [{initialCallback:{from:'register'}},false,'register'],
    [{initialRecord,requestedPage:'account'},true,'loading'],
    [{requestedPage:'account'},false,'login'],
    [{requestedPage:'team-profile'},true,'continue'],
    [{requestedPage:'forgot'},false,'forgot'],
    [{},true,'continue'],[{},false,'login'],
  ];
  for (const [runtime,candidates,want] of cases) assert.equal(resolveInitialPage(runtime,candidates,protectedPages),want);
});
