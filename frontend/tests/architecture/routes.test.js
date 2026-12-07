import test from 'node:test';
import assert from 'node:assert/strict';
import { pages, workspacePages, activityPages, canRenderWorkspace } from '../../src/config/routes.config.ts';
import { compactPageIds as simplePages } from '../../src/layouts/AuthLayout/presentation.js';

test('all route policy entries have page metadata', () => {
  for (const page of [...simplePages,...workspacePages,...activityPages]) assert.ok(Object.hasOwn(pages,page),page);
});
test('workspace shell requires selected session and canonical user', () => {
  assert.equal(canRenderWorkspace('account',null,{id:'1'}),false);
  assert.equal(canRenderWorkspace('account',{id:'42'},null),false);
  assert.equal(canRenderWorkspace('login',{id:'42'},{id:'1'}),false);
  assert.equal(canRenderWorkspace('account',{id:'42'},{id:'1'}),true);
});
