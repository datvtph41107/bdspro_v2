import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRouteTarget, sameRouteTarget, normalizeRouteTarget, readRoute, pagePath, renderPath, startupPrivatePath } from '../../src/routes/location.ts';

const profile={page:'profile',teamId:null};
const team={page:'team-profile',teamId:'17'};
test('guest routes preserve the exact authenticated page and team',()=>{
  for(const current of [profile,team,{page:'mfa-enrollment',teamId:null},{page:'onboarding',teamId:null}]) {
    for(const target of ['login','register','sign-in-timeout']) {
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


test('personal detail is a resumable distinct route and never a team ID',()=>{
    const personal={page:'personal-workspace-detail',teamId:null,workspaceId:'17'};
    const path='/workspaces/personal/17';
    assert.deepEqual(readRoute(path),personal);
    assert.equal(pagePath(personal.page,null,'17'),path);
    assert.equal(renderPath(personal.page,null,'17'),path);
    assert.deepEqual(normalizeRouteTarget(personal.page,'99','17'),personal);
    assert.deepEqual(normalizeRouteTarget(personal.page,null,'0'),{page:'personal-workspace',teamId:null});
    assert.deepEqual(readRoute('/workspaces/personal/9223372036854775808'),{page:null,teamId:null});
    assert.equal(sameRouteTarget(personal,{...personal,workspaceId:'18'}),false);
    assert.deepEqual(resolveRouteTarget('login',null,personal,true,true),personal);
    assert.deepEqual(resolveRouteTarget(personal.page,null,{page:'login',teamId:null},false,undefined,'17'),{page:'continue',teamId:null});
    assert.deepEqual(normalizeRouteTarget('profile',null,'17'),{page:'profile',teamId:null});
});

test('selected startup normalizes guest URL to admitted destination before router mount',()=>{
    const account={page:'account',teamId:null};
    const personal={page:'personal-workspace-detail',teamId:null,workspaceId:'17'};
    assert.equal(startupPrivatePath('account',readRoute('/continue'),true,false),'/account');
    assert.equal(startupPrivatePath('account',readRoute('/account/'),true,false),'/account');
    assert.equal(startupPrivatePath('profile',profile,true,false),'/account/profile');
    assert.equal(startupPrivatePath('team-profile',team,true,false),'/workspaces/17/settings/profile');
    assert.equal(startupPrivatePath(personal.page,personal,true,false),'/workspaces/personal/17');
    assert.equal(startupPrivatePath('account',account,false,false),null);
    assert.equal(startupPrivatePath('account',account,true,true),null);
    assert.equal(startupPrivatePath('continue',readRoute('/continue'),false,false),null);
    assert.equal(startupPrivatePath('continue',readRoute('/continue'),true,false),'/continue');
});

test('continue is explicitly accessible without changing the session; switch form is session-bound',()=>{
    assert.deepEqual(resolveRouteTarget('continue',null,team,true,true),{page:'continue',teamId:null});
    assert.deepEqual(resolveRouteTarget('switch-account',null,{page:'continue',teamId:null},true,true),{page:'switch-account',teamId:null});
    assert.deepEqual(resolveRouteTarget('switch-account',null,profile,false,undefined),{page:'continue',teamId:null});
    assert.deepEqual(resolveRouteTarget('continue',null,profile,true,false),{page:'onboarding',teamId:null});
});
