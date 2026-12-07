import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialPage } from '../../src/app/initialPage.ts';
const protectedPages=['account','team-profile'];
test('startup resolves proofs before candidates and retains protected destinations only with a selected record',()=>{
  const initialRecord={id:'42'};
  const cases=[
    [{initialEmailChangeAuthorization:{},initialResetLink:{},initialRecord},true,'change-email-authorize'],
    [{initialEmailChangeLink:{},initialRecord},true,'change-email-verify'],
    [{initialRegistrationLink:{},initialRecord},true,'register-link'],
    [{initialResetLink:{},initialRecord},true,'reset-link'],
    [{initialCallback:{intent:'link'},initialRecord},true,'google-link'],
    [{initialCallback:{from:'register'}},false,'register'],
    [{initialRecord,requestedPage:'account'},true,'account'],
    [{initialRecord,requestedPage:'continue'},true,'continue'],
    [{initialRecord,requestedPage:'switch-account'},true,'switch-account'],
    [{requestedPage:'switch-account'},false,'login'],
    [{initialRecord,initialCallback:{intent:'login',from:'switch-account'}},true,'switch-account'],
    [{initialRecord,initialCallback:{error:'google_authentication_failed',from:'switch-account'}},true,'switch-account'],
    [{requestedPage:'account'},false,'continue'],
    [{requestedPage:'continue'},false,'continue'],
    [{requestedPage:'continue'},true,'continue'],
    [{requestedPage:'login'},true,'login'],
    [{requestedPage:'register'},true,'register'],
    [{initialRecord,requestedPage:'login'},true,'account'],
    [{requestedPage:'team-profile'},true,'continue'],
    [{requestedPage:'forgot'},false,'forgot'],
    [{},true,'continue'],[{},false,'login'],
  ];
  for (const [runtime,candidates,want] of cases) assert.equal(resolveInitialPage(runtime,candidates,protectedPages),want);
});
