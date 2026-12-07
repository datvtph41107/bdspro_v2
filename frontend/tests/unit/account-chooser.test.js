import test from 'node:test';
import assert from 'node:assert/strict';
import reducer, { initialSession, receiveCandidates, receiveCandidateCheck, receiveProfile, selectSession, selectSessionCandidates } from '../../src/redux/slices/session.slice.ts';

const a = { id: '41', createdAt: '2026-01-01T00:00:00Z', mode: 'short', user: { id: '7', email: 'a@example.invalid', displayName: 'A' } };
const b = { ...a, id: '42', user: { id: '8', email: 'b@example.invalid', displayName: 'B' } };
const state = (session, page = 'continue', revision = 0) => ({ session, navigation: { page, revision } });

test('only verified browser sessions are eligible to continue', () => {
  let session = initialSession(null, [a, b]);
  assert.equal(selectSessionCandidates(state(session)).verifiedCandidates.length, 0);
  assert.equal(selectSessionCandidates(state(session)).candidatesPending, true);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [{ record: a, kind: 'valid' }, { record: b, kind: 'unavailable' }]));
  const result = selectSessionCandidates(state(session));
  assert.deepEqual(result.verifiedCandidates, [a]);
  assert.equal(result.candidateUnavailable, true);
  assert.equal(selectSessionCandidates(state(session, 'login', 1)).verifiedCandidates.length, 0);
  assert.equal(selectSessionCandidates(state(reducer(session, selectSession(null)))).verifiedCandidates.length, 0);
});

test('sign out removes the revoked session without exposing remembered accounts', () => {
  let session = initialSession(null, [a, b]);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [{ record: a, kind: 'valid' }, { record: b, kind: 'valid' }]));
  session = reducer(session, receiveCandidates([b]));
  assert.deepEqual(selectSessionCandidates(state(session)).verifiedCandidates, [b]);
  session = reducer(session, receiveCandidates([]));
  const empty = selectSessionCandidates(state(session));
  assert.deepEqual(empty.verifiedCandidates, []);
  assert.equal(empty.candidatesPending, false);
  assert.equal(empty.candidateUnavailable, false);
});

test('empty chooser waits for initial verification, then distinguishes no sessions from discovery failure', () => {
  let session = initialSession();
  assert.equal(selectSessionCandidates(state(session)).candidatesPending, true);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [], true));
  assert.equal(selectSessionCandidates(state(session)).candidateUnavailable, true);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, []));
  assert.equal(selectSessionCandidates(state(session)).candidateUnavailable, false);
  assert.equal(selectSessionCandidates(state(session)).candidatesPending, false);
});


test('chooser rows are derived by account identity and newest verified session',()=>{
  const newer={...a,id:'43',createdAt:'2026-01-02T00:00:00Z'};
  let session=initialSession(null,[a,b,newer]);
  session=reducer(session,receiveCandidateCheck('continue',0,0,[{record:a,kind:'valid'},{record:b,kind:'valid'},{record:newer,kind:'valid'}]));
  const result=selectSessionCandidates(state(session));
  assert.deepEqual(result.verifiedAccounts,[newer,b]);
  assert.equal(result.verifiedCandidates.length,3);
  assert.equal(result.canReturnToAccounts,false);
  assert.equal(result.chooserEmpty,false);
  session=reducer(session,receiveCandidateCheck('login',1,0,[{record:a,kind:'valid'}]));
  assert.equal(selectSessionCandidates(state(session,'login',1)).canReturnToAccounts,true);
  assert.equal(selectSessionCandidates(state(session,'register',1)).canReturnToAccounts,false);
});

test('changed email invalidates evidence while a display name update does not',()=>{
  let session=initialSession(null,[a]);
  session=reducer(session,receiveCandidateCheck('continue',0,0,[{record:a,kind:'valid'}]));
  session=reducer(session,receiveCandidates([{...a,user:{...a.user,displayName:'Renamed'}}]));
  assert.equal(selectSessionCandidates(state(session)).verifiedAccounts[0].user.displayName,'Renamed');
  session=reducer(session,receiveCandidates([{...a,user:{...a.user,email:'changed@example.invalid'}}]));
  assert.equal(selectSessionCandidates(state(session)).verifiedCandidates.length,0);
  assert.equal(selectSessionCandidates(state(session)).candidatesPending,true);
  assert.equal(selectSessionCandidates(state(session)).chooserEmpty,false);
});


test('profile changes retain the same selection reference when metadata is unchanged',()=>{
  let session=initialSession(a);
  const selection=session.selection;
  const profile={
    user:{...a.user,emailVerified:true,hasPassword:true},
    occupation:'broker',onboardingCompleted:true,
    details:{isPublic:false,bio:'First',website:'',twitterUsername:'',githubUsername:''},
    session:{...a,current:true},
  };
  session=reducer(session,receiveProfile(a,profile,0));
  assert.equal(session.selection,selection);
  const edited={...profile,details:{...profile.details,bio:'Second'}};
  session=reducer(session,receiveProfile(a,edited,0));
  assert.equal(session.selection,selection);
  assert.equal(session.profile.details.bio,'Second');
  const renamed={...a,user:{...a.user,displayName:'Renamed'}};
  session=reducer(session,receiveProfile(renamed,{...edited,user:{...edited.user,displayName:'Renamed'}},0));
  assert.notEqual(session.selection,selection);
  assert.equal(session.selection.user.displayName,'Renamed');
});
