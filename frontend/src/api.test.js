import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from './core/http/request.js';
import { api } from './core/http/api.js';
import { authService } from './services/authService.js';
import { sessionService } from './services/sessionService.js';
import { mfaService } from './services/mfaService.js';
const date='2026-01-01T00:00:00Z';
const fixtureSession={id:'42',createdAt:date,mode:'short',authMethod:'password',secondFactor:'',userAgent:'fixture',current:true,idleTimeoutSeconds:1800,authenticatedAt:date,lastSeenAt:date,idleExpiresAt:'2026-01-01T00:30:00Z',expiresAt:'2026-01-01T12:00:00Z'};
const fixtureLogin={transport:'cookie',session:fixtureSession,expiresAt:fixtureSession.expiresAt,user:{id:'7',email:'a@example.invalid',displayName:'Fixture',emailVerified:true,hasPassword:true}};
test('browser uses explicit cookie issuance and selector; never Authorization', async () => {
  const original=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async (path,options)=>{
    calls.push({path,...options});
    const payload=path==='/api/v1/auth/session'?{status:'active',session:fixtureSession}
      :path==='/api/v1/auth/google/start'?{authorizationUrl:'https://accounts.google.com/o/oauth2/v2/auth?state=fixture',browserToken:'fixture',expiresIn:'600'}
      :path==='/api/v1/auth/login'?fixtureLogin
      :path==='/api/v1/auth/google/complete'?(options.headers['X-BDSPro-Session']?{status:'google_linked',signInRequired:true}:fixtureLogin)
      :{status:'ok'};
    return {ok:true,headers:new Headers(),json:async()=>payload};
  };
  try {
    await authService.login({email:'a@example.invalid',password:'fixture'});
    await authService.googleComplete({code:'fixture',state:'fixture',browserToken:'fixture'});
    await authService.googleComplete({code:'fixture',state:'fixture',browserToken:'fixture'},'42');
    await authService.googleStart('link','42');
    await sessionService.session('42');
    await sessionService.logout('42');
    await authService.register({email:'a@example.invalid'});
    assert.equal(calls.length,7);
    for(const c of calls){
      assert.equal(c.credentials,'same-origin');
      assert.equal(c.redirect,'error');
      assert.equal(c.headers.Authorization,undefined);
    }
    for(const c of calls.slice(0,2)){
      assert.equal(c.headers['X-BDSPro-Transport'],'cookie');
      assert.equal(c.headers['X-BDSPro-Session'],undefined);
    }
    for(const c of calls.slice(2,6)){
      assert.equal(c.headers['X-BDSPro-Session'],'42');
      assert.equal(c.headers['X-BDSPro-Transport'],undefined);
    }
    assert.equal(calls[6].headers['X-BDSPro-Session'],undefined);
    assert.equal(calls[6].headers['X-BDSPro-Transport'],undefined);
    assert.throws(()=>api.session('secret-bearer'),/invalid_session_id/);
    await assert.rejects(()=>api.issuance.post('/me',{}),/invalid_session_transport/);
    assert.equal(calls.length,7);
  } finally { globalThis.fetch=original; }
});

test('MFA completion uses cookie issuance without a selected session or bearer', async () => {
  const original = globalThis.fetch;
  const body = { loginProof: 'fixture-proof', browserToken: 'fixture-browser', factor: 'recovery', code: 'fixture-code' };
  globalThis.fetch = async (path, options) => {
    assert.equal(path, '/api/v1/auth/mfa/complete');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['X-BDSPro-Transport'], 'cookie');
    assert.equal(options.headers['X-BDSPro-Session'], undefined);
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.cache, 'no-store');
    assert.deepEqual(JSON.parse(options.body), body);
    return { ok: true, headers: new Headers(), json: async () => fixtureLogin };
  };
  try { await mfaService.completeMFA(body); } finally { globalThis.fetch = original; }
});

test('MFA status reads only the selected authenticated session', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (path, options) => {
    assert.equal(path, '/api/v1/me/mfa');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers['X-BDSPro-Session'], '42');
    assert.equal(options.headers['X-BDSPro-Transport'], undefined);
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.body, undefined);
    assert.equal(options.cache, 'no-store');
    return { ok: true, headers: new Headers(), json: async () => ({ enabled: true, passwordConfigured: true, recoveryCodesRemaining: 9 }) };
  };
  try {
    assert.deepEqual(await mfaService.mfaStatus('42'), { enabled: true, passwordConfigured: true, recoveryCodesRemaining: 9 });
  } finally { globalThis.fetch = original; }
});

test('enrollment mutations use only the selected authenticated session', async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push({path, options});
    return {ok:true,headers:new Headers(),json:async()=>({status:'fixture'})};
  };
  try {
    const body = {generation:'fixture',code:'123456'};
    await mfaService.startMFAEnrollment({currentPassword:'fixture'},'42');
    await mfaService.confirmMFAEnrollment(body,'42');
    await mfaService.cancelMFAEnrollment({generation:'fixture'},'42');
    assert.deepEqual(calls.map(c=>c.path), ['start','confirm','cancel'].map(name=>'/api/v1/me/mfa/enroll/'+name));
    for (const {options} of calls) {
      assert.equal(options.method,'POST');
      assert.equal(options.headers['X-BDSPro-Session'],'42');
      assert.equal(options.headers['X-BDSPro-Transport'],undefined);
      assert.equal(options.cache,'no-store');
    }
  } finally {globalThis.fetch=original;}
});

test('MFA management mutations use authenticated session transport', async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push({path, options});
    return {ok:true,headers:new Headers(),json:async()=>({status:'fixture'})};
  };
  try {
    const body = {currentPassword:'fixture',factor:'recovery',code:'fixture'};
    await mfaService.regenerateRecoveryCodes(body,'42');
    await mfaService.disableMFA(body,'42');
    assert.deepEqual(calls.map(c=>c.path), ['/api/v1/me/mfa/recovery/regenerate','/api/v1/me/mfa/disable']);
    for (const {options} of calls) {
      assert.equal(options.method,'POST');
      assert.equal(options.headers['X-BDSPro-Session'],'42');
      assert.equal(options.headers['X-BDSPro-Transport'],undefined);
      assert.equal(options.headers.Authorization,undefined);
      assert.equal(options.cache,'no-store');
      assert.deepEqual(JSON.parse(options.body),body);
    }
  } finally {globalThis.fetch=original;}
});

test('HTTP transport rejects non-API and cross-origin paths before fetch', async () => {
  const original = globalThis.fetch;
  let sent = 0;
  globalThis.fetch = async () => { sent++; throw new Error('unexpected fetch'); };
  try {
    for (const path of ['https://example.invalid/api/v1/me','//example.invalid/api/v1/me','//bdspro.invalid/api/v1/me','/api/v1/../../outside','/auth/google/callback','/api/v1/me#proof','/api/v1/\\\\example.invalid']) {
      await assert.rejects(() => request(path), /invalid_api_path/);
    }
    assert.equal(sent,0);
  } finally { globalThis.fetch = original; }
});

test('request preserves cancellation before fetch and during response body read',async()=>{
  const original=globalThis.fetch;
  let calls=0;
  const controller=new AbortController();
  try {
    globalThis.fetch=async()=>{calls++;throw new Error('unexpected fetch')};
    controller.abort();
    await assert.rejects(()=>api.public.get('/me',{signal:controller.signal}),{name:'AbortError'});
    assert.equal(calls,0);
    const bodyController=new AbortController();
    globalThis.fetch=async(path,options)=>({
      ok:false,status:401,headers:new Headers(),
      json:async()=>{bodyController.abort();options.signal.throwIfAborted()},
    });
    await assert.rejects(()=>api.public.get('/me',{signal:bodyController.signal}),{name:'AbortError'});
    globalThis.fetch=async()=>({ok:false,status:401,headers:new Headers({'X-Request-ID':'fixture-id'}),json:async()=>{throw new SyntaxError('invalid JSON')}});
    await assert.rejects(()=>api.public.get('/me'),err=>err.code==='unexpected_response'&&err.status===401&&err.requestId==='fixture-id'&&!err.isSessionInvalid());
  }finally{globalThis.fetch=original}
});
