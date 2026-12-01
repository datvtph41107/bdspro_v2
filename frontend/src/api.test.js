import test from 'node:test';
import assert from 'node:assert/strict';
import { auth, api } from './api.js';

test('browser uses explicit cookie issuance and selector; never Authorization', async () => {
  const original=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async (path,options)=>{
    calls.push({path,...options});
    return {ok:true,json:async()=>({status:'ok'})};
  };
  try {
    await auth.login({email:'a@example.invalid',password:'fixture'});
    await auth.googleComplete({code:'fixture',state:'fixture',browserToken:'fixture'});
    await auth.googleComplete({code:'fixture',state:'fixture',browserToken:'fixture'},'42');
    await auth.googleStart('link','42');
    await auth.session('42');
    await auth.logout('42');
    await auth.register({email:'a@example.invalid'});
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
    await assert.rejects(()=>api('/api/v1/me',{sessionId:'secret-bearer'}),/invalid_session_id/);
    await assert.rejects(()=>api('/api/v1/me',{sessionId:'42',cookieLogin:true}),/invalid_session_id/);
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
    return { ok: true, json: async () => ({ transport: 'cookie', session: {}, user: {} }) };
  };
  try { await auth.completeMFA(body); } finally { globalThis.fetch = original; }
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
    return { ok: true, json: async () => ({ enabled: true, passwordConfigured: true, recoveryCodesRemaining: 9 }) };
  };
  try {
    assert.deepEqual(await auth.mfaStatus('42'), { enabled: true, passwordConfigured: true, recoveryCodesRemaining: 9 });
  } finally { globalThis.fetch = original; }
});

test('enrollment mutations use only the selected authenticated session', async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push({path, options});
    return {ok:true,json:async()=>({status:'fixture'})};
  };
  try {
    const body = {generation:'fixture',code:'123456'};
    await auth.startMFAEnrollment({currentPassword:'fixture'},'42');
    await auth.confirmMFAEnrollment(body,'42');
    await auth.cancelMFAEnrollment({generation:'fixture'},'42');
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
    return {ok:true,json:async()=>({status:'fixture'})};
  };
  try {
    const body = {currentPassword:'fixture',factor:'recovery',code:'fixture'};
    await auth.regenerateRecoveryCodes(body,'42');
    await auth.disableMFA(body,'42');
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
