import test from 'node:test';
import assert from 'node:assert/strict';
import { canWarmRoute } from '../../src/routes/routePreload.ts';
import { routePrivate, routePublic } from '../../src/config/routes.config.ts';

const normal = {visible:true,online:true,effectiveType:'4g'};
test('optional warming only targets durable protected routes',()=>{
    assert.equal(canWarmRoute(routePrivate.notifications.id,normal),true);
    assert.equal(canWarmRoute(routePrivate.teamProfile.id,normal),true);
    for(const page of [routePublic.signIn.id,routePublic.resetPassword.id,routePrivate.mfaEnrollment.id,routePrivate.deleteAccount.id,'unknown'])
        assert.equal(canWarmRoute(page,normal),false);
});
test('warming is skipped when bandwidth or visibility is constrained',()=>{
    for(const changes of [{visible:false},{online:false},{saveData:true},{effectiveType:'slow-2g'},{effectiveType:'2g'},{effectiveType:'3g'}])
        assert.equal(canWarmRoute(routePrivate.account.id,{...normal,...changes}),false);
    assert.equal(canWarmRoute(routePrivate.account.id,{visible:true,online:true}),true);
});
