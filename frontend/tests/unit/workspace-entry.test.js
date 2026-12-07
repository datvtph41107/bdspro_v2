import test from 'node:test';
import assert from 'node:assert/strict';
import { workspaceEntryTarget } from '../../src/routes/workspaceEntry.ts';
import { routePrivate } from '../../src/config/routes.config.ts';

test('explicit team choice carries its exact ID to team settings',()=>{
    assert.deepEqual(workspaceEntryTarget({kind:'team',id:'17'}),{page:routePrivate.teamProfile.id,teamId:'17'});
    assert.deepEqual(workspaceEntryTarget({kind:'team',id:'18'}),{page:routePrivate.teamProfile.id,teamId:'18'});
});
test('personal choice retains exact workspace ID, never a team ID',()=>{
    assert.deepEqual(workspaceEntryTarget({kind:'personal',id:'17'}),{page:routePrivate.personalWorkspaceDetail.id,teamId:null,workspaceId:'17'});
});
test('unknown kind or malformed ID never becomes a team route',()=>{
    for(const entry of [{kind:'team',id:'../account'},{kind:'other',id:'17'},{kind:'personal',id:'0'}]){
        assert.deepEqual(workspaceEntryTarget(entry),{page:routePrivate.workspaces.id,teamId:null});
    }
});
