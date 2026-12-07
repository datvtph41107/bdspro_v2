import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthInteraction } from '../../src/core/security/authInteraction.ts';

const first='11111111-1111-4111-8111-111111111111';
const second='22222222-2222-4222-8222-222222222222';
const fixture=()=>{
  const map=new Map();
  const storage=()=>({getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)});
  return {map,storage};
};

test('one interaction is reused for login and account chooser and reload',()=>{
  const {storage}=fixture();
  const interaction=createAuthInteraction(storage,()=>first);
  assert.equal(interaction.path('/sign-in',true),'/sign-in?authFlowId='+first);
  assert.equal(interaction.path('/continue',true),'/continue?authFlowId='+first);
  const reload=createAuthInteraction(storage,()=>second);
  assert.equal(reload.path('/sign-in',true),'/sign-in?authFlowId='+first);
  assert.equal(reload.path('/account',false),'/account');
  const next=createAuthInteraction(storage,()=>second);
  assert.equal(next.path('/sign-in',true),'/sign-in?authFlowId='+second);
});

test('invalid saved metadata is replaced and unavailable storage is optional',()=>{
  const {map,storage}=fixture();
  createAuthInteraction(storage,()=>first).path('/sign-in',true);
  const key=[...map.keys()][0];
  map.set(key,'untrusted');
  assert.equal(createAuthInteraction(storage,()=>second).path('/continue',true),'/continue?authFlowId='+second);
  const memory=createAuthInteraction(()=>{throw Error('blocked')},()=>first);
  assert.equal(memory.path('/sign-in',true),'/sign-in?authFlowId='+first);
  assert.equal(memory.path('/continue',true),'/continue?authFlowId='+first);
  assert.equal(createAuthInteraction(()=>{throw Error('blocked')},()=>{throw Error('unavailable')}).path('/sign-in',true),'/sign-in');
});
