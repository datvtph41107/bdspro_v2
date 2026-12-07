import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRouteTarget, sameRouteTarget } from '../../src/routes/location.ts';

const profile={page:'profile',teamId:null};
const team={page:'team-profile',teamId:'17'};
test('guest routes preserve the exact authenticated page and team',()=>{
  for(const current of [profile,team,{page:'mfa-enrollment',teamId:null},{page:'onboarding',teamId:null}]) {
    for(const target of ['login','register','continue','sign-in-timeout']) {
      assert.deepEqual(resolveRouteTarget(target,null,current,true,true),current);
    }
  }
});
test('selected but unconfirmed sessions preserve the pending protected target',()=>{
  assert.deepEqual(resolveRouteTarget('login',null,team,true,undefined),team);
});
test('private admission requires an explicit selection; proof routes remain available',()=>{
  const login={page:'login',teamId:null};
  assert.deepEqual(resolveRouteTarget('profile',null,login,false,undefined),{page:'continue',teamId:null});
  assert.deepEqual(resolveRouteTarget('team-profile','17',login,false,undefined),{page:'continue',teamId:null});
  assert.deepEqual(resolveRouteTarget('forgot',null,profile,true,true),{page:'forgot',teamId:null});
  assert.deepEqual(resolveRouteTarget('register',null,login,false,undefined),{page:'register',teamId:null});
});
test('fallbacks are used only when the current target cannot be retained',()=>{
  const login={page:'login',teamId:null};
  assert.deepEqual(resolveRouteTarget('register',null,login,true,true),{page:'account',teamId:null});
  assert.deepEqual(resolveRouteTarget('register',null,login,true,false),{page:'onboarding',teamId:null});
  assert.deepEqual(resolveRouteTarget('team-profile','bad',profile,true,true),{page:'workspaces',teamId:null});
});
test('route identity includes team but not incidental history metadata',()=>{
  assert.equal(sameRouteTarget(team,{...team,revision:9}),true);
  assert.equal(sameRouteTarget(team,{...team,teamId:'18'}),false);
  assert.equal(sameRouteTarget(team,profile),false);
});
