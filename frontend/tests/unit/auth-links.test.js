import test from 'node:test';
import assert from 'node:assert/strict';
import { readResetLink, readRegistrationLink, readEmailChangeLink, readEmailChangeAuthorization, readCallback, saveOAuthAttempt } from '../../src/core/security/authLinks.ts';

function browser(path) {
  let current = new URL(path,'https://bdspro.invalid');
  const store = new Map();
  const old = Object.fromEntries(['location','history','sessionStorage'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  Object.defineProperty(globalThis,'location',{configurable:true,get:()=>current});
  globalThis.history={replaceState(_state,_title,url){ current = new URL(url,current); }};
  globalThis.sessionStorage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)};
  return {store,cleanup(){for(const [key,descriptor] of Object.entries(old)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}};
}

test('email proofs are consumed from the matching URL and removed immediately',()=>{
  for(const [path,read,expected] of [
    ['/auth/password/reset#email=a%40example.invalid&token=proof',readResetLink,{email:'a@example.invalid',token:'proof'}],
    ['/auth/register/verify#email=A%40example.invalid&token=proof',readRegistrationLink,{email:'a@example.invalid',token:'proof'}],
    ['/auth/email/change/verify#session=42&email=a%40example.invalid&token=proof',readEmailChangeLink,{id:'42',email:'a@example.invalid',token:'proof'}],
    ['/auth/email/change/authorize#session=42&token=proof',readEmailChangeAuthorization,{id:'42',token:'proof'}],
  ]) {const b=browser(path);try{assert.deepEqual(read(),expected);assert.equal(location.pathname,'/');assert.equal(location.hash,'');assert.equal(read(),null);assert.equal(b.store.size,0);}finally{b.cleanup();}}
});
test('Google callback consumes attempt, rejects mismatched state and strips query',()=>{
  const b=browser('/auth/google/callback?code=proof&state=wrong');
  try{saveOAuthAttempt({state:'right',intent:'login',startedAt:Date.now(),browserToken:'browser-proof'});assert.ok(readCallback().error);assert.equal(b.store.size,0);assert.equal(location.search,'');assert.equal(readCallback(),null);}finally{b.cleanup();}
});
test('valid Google callback preserves intent and browser binding only in returned state',()=>{
  const b=browser('/auth/google/callback?code=proof&state=right');
  try{saveOAuthAttempt({state:'right',intent:'login',startedAt:Date.now(),browserToken:'browser-proof',staySignedIn:true,from:'register'});assert.deepEqual(readCallback(),{intent:'login',code:'proof',state:'right',browserToken:'browser-proof',staySignedIn:true,from:'register'});assert.equal(b.store.size,0);assert.equal(location.search,'');}finally{b.cleanup();}
});

test('callback URL is scrubbed even when browser storage is denied',()=>{
  const b=browser('/auth/google/callback?code=fixture&state=fixture');
  try {
    globalThis.sessionStorage.getItem=()=>{throw new Error('storage denied')};
    assert.deepEqual(readCallback(),{error:'invalid_or_expired_google_state'});
    assert.equal(location.search,'');assert.equal(location.pathname,'/');
  } finally {b.cleanup()}
});

test('Google callback rejects malformed timestamps, browser binding and duplicate query parameters',()=>{
  const now=Date.now();
  const valid={state:'right',intent:'login',startedAt:now,browserToken:'browser-proof'};
  for(const [path,patch] of [
    ['/auth/google/callback?code=proof&state=right',{startedAt:undefined}],
    ['/auth/google/callback?code=proof&state=right',{startedAt:String(now)}],
    ['/auth/google/callback?code=proof&state=right',{startedAt:now+60000}],
    ['/auth/google/callback?code=proof&state=right',{startedAt:now-600000}],
    ['/auth/google/callback?code=proof&state=right',{browserToken:''}],
    ['/auth/google/callback?code=proof&state=right&state=wrong',{}],
    ['/auth/google/callback?code=proof&code=other&state=right',{}],
  ]){
    const b=browser(path);
    try{
      saveOAuthAttempt({...valid,...patch});
      assert.equal(readCallback().error,'invalid_or_expired_google_state');
      assert.equal(b.store.size,0);
      assert.equal(location.search,'');
    }finally{b.cleanup()}
  }
});
