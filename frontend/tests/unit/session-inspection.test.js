import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionRuntime } from '../../src/core/session/sessionRuntime.ts';
import { records } from '../../src/core/session/sessionStorage.ts';

const record = {
  id: '41', createdAt: '2026-01-01T00:00:00Z', mode: 'short',
  user: { id: '7', email: 'example@example.test', displayName: 'Example' },
};

function fixture() {
  const pending = [];
  const runtime = createSessionRuntime({
    readSession: id => new Promise((resolve, reject) => pending.push({ id, resolve, reject })),
    sendActivity: async () => {},
  });
  return { runtime, pending };
}

test('concurrent exact-identity inspections share a request, completed results do not', async () => {
  const { runtime, pending } = fixture();
  const first = runtime.inspect(record);
  const second = runtime.inspect({ ...record });
  assert.equal(pending.length, 1);
  pending[0].resolve({ session: record });
  assert.equal((await first).kind, 'valid');
  assert.equal((await second).kind, 'valid');
  const third = runtime.inspect(record);
  assert.equal(pending.length, 2);
  pending[1].resolve({ session: record });
  assert.equal((await third).kind, 'valid');
});

test('fresh inspection bypasses pending validation and supersedes its result', async () => {
  const { runtime, pending } = fixture();
  const before = runtime.inspect(record);
  const after = runtime.inspect(record, { fresh: true });
  assert.equal(pending.length, 2);
  pending[1].reject({ status: 401, code: 'invalid_session', body: { reason: 'logout' } });
  assert.equal((await after).kind, 'invalid');
  pending[0].resolve({ session: record });
  assert.equal((await before).kind, 'invalid');
});

test('different identities do not share validation', async () => {
  const { runtime, pending } = fixture();
  const other = { ...record, createdAt: '2026-01-02T00:00:00Z' };
  const first = runtime.inspect(record);
  const second = runtime.inspect(other);
  assert.equal(pending.length, 2);
  pending[0].resolve({ session: record });
  pending[1].resolve({ session: other });
  assert.equal((await first).kind, 'valid');
  assert.equal((await second).kind, 'valid');
});

test('network failures are unavailable and not cached as authentication results', async () => {
  const { runtime, pending } = fixture();
  const first = runtime.inspect(record);
  pending[0].reject(new Error('network'));
  assert.equal((await first).kind, 'unavailable');
  const second = runtime.inspect(record);
  assert.equal(pending.length, 2);
  pending[1].resolve({ session: record });
  assert.equal((await second).kind, 'valid');
});

function storageFixture() {
  const old = Object.fromEntries(['localStorage','sessionStorage'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const key of Object.keys(old)){
    const data=new Map();
    Object.defineProperty(globalThis,key,{configurable:true,value:{
      get length(){return data.size},key:i=>[...data.keys()][i]??null,
      getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key),
    }});
  }
  return ()=>{for(const [key,descriptor] of Object.entries(old)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key]}};
}
const issuance={transport:'cookie',session:record,user:record.user};

test('discovery restores only metadata and ignores superseded visits', async()=>{
  const restore=storageFixture();
  try {
    let resolve;
    let reads=0;
    const runtime=createSessionRuntime({
      discoverSessions:()=>new Promise(done=>{resolve=done}),
      readSession:async()=>{reads++;return {session:record}}, sendActivity:async()=>{},
    });
    let active=true;
    const stale=runtime.recoverCandidates(()=>active);
    active=false;
    resolve([record]);
    await stale;
    assert.deepEqual(records(),[]);
    active=true;
    const current=runtime.recoverCandidates(()=>active);
    resolve([{...record,accessToken:'not-metadata'}]);
    const discovered=await current;
    assert.deepEqual(records(),[record]);
    assert.deepEqual(discovered,[record]);
    assert.equal(reads,0,'discovery is one server snapshot; profile admission is separate');
    const next={...record,id:'99'};
    const replacement=runtime.recoverCandidates(()=>true);
    resolve([next]);
    assert.deepEqual(await replacement,[next]);
    assert.deepEqual(records(),[next]);
    const ambiguous=runtime.recoverCandidates(()=>true);
    resolve([record,next]);
    await assert.rejects(ambiguous,/unexpected_response/);
    assert.deepEqual(records(),[next]);
    const empty=runtime.recoverCandidates(()=>true);
    resolve([]);
    assert.deepEqual(await empty,[]);
    assert.deepEqual(records(),[]);
  } finally {restore()}
});

test('cookie acceptance shares the in-flight confirmation with candidate reads',async()=>{
  const restore=storageFixture();
  try{
    const {runtime,pending}=fixture();
    const accepted=runtime.accept(issuance);
    const concurrent=runtime.inspect(record);
    assert.equal(pending.length,1);
    pending[0].resolve({session:record});
    assert.deepEqual(await accepted,record);
    assert.equal((await concurrent).kind,'valid');
    assert.deepEqual(records(),[record]);
  }finally{restore()}
});

test('cookie acceptance removes only proven invalid candidates',async()=>{
  const restore=storageFixture();
  try{
    const {runtime,pending}=fixture();
    const unavailable=runtime.accept(issuance);
    pending[0].reject({status:401,code:'unexpected_response'});
    await assert.rejects(unavailable,error=>error.code==='unexpected_response');
    assert.deepEqual(records(),[record]);
    const invalid=runtime.accept(issuance);
    pending[1].reject({status:401,code:'invalid_session'});
    await assert.rejects(invalid,error=>error.code==='invalid_session');
    assert.deepEqual(records(),[]);
    const mismatch=runtime.accept(issuance);
    pending[2].resolve({session:{...record,id:'99'}});
    await assert.rejects(mismatch,/session_identity_mismatch/);
    assert.deepEqual(records(),[]);
  }finally{restore()}
});


test('aborted discovery never admits metadata from a late response',async()=>{
  const restore=storageFixture();
  try {
    let resolve, receivedSignal, calls=0;
    const runtime=createSessionRuntime({
      discoverSessions:options=>{calls++; receivedSignal=options?.signal; return new Promise(done=>{resolve=done})},
      readSession:async()=>({session:record}), sendActivity:async()=>{},
    });
    const controller=new AbortController();
    const pending=runtime.recoverCandidates(()=>true,controller.signal);
    assert.equal(receivedSignal,controller.signal);
    controller.abort();
    resolve([record]);
    assert.deepEqual(await pending,[]);
    assert.deepEqual(records(),[]);
    assert.deepEqual(await runtime.recoverCandidates(()=>true,controller.signal),[]);
    assert.equal(calls,1);
  } finally {restore()}
});


test('monitor cleanup aborts its candidate discovery and detaches browser listeners',{timeout:2000},async()=>{
  const restoreStorage=storageFixture();
  const old=Object.fromEntries(['window','document','BroadcastChannel'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const windowTarget=new EventTarget();
  const documentTarget=Object.assign(new EventTarget(),{visibilityState:'visible'});
  let stop;
  try {
    for(const [key,value] of Object.entries({window:windowTarget,document:documentTarget,BroadcastChannel:undefined})){
      Object.defineProperty(globalThis,key,{configurable:true,value});
    }
    let started,release,signal,calls=0,registryEvents=0;
    const entered=new Promise(resolve=>{started=resolve});
    const gate=new Promise(resolve=>{release=resolve});
    const runtime=createSessionRuntime({
      discoverSessions:async options=>{signal=options.signal;started();await gate;return [record]},
      readSession:async()=>({session:record}),readProfile:async()=>({}),sendActivity:async()=>{},
    });
    let check;
    stop=runtime.monitor({
      current:()=>null,checkSelected:()=>assert.fail('unexpected selected read'),
      shouldCheckCandidates:()=>true,onRegistryChange:()=>{registryEvents++},
      checkCandidates:(_fresh,active,abortSignal)=>{
        calls++;check=runtime.recoverCandidates(active,abortSignal);return check;
      },
    });
    windowTarget.dispatchEvent(new Event('focus'));
    await entered;
    assert.equal(signal.aborted,false);
    stop();
    assert.equal(signal.aborted,true);
    release();
    assert.deepEqual(await check,[]);
    assert.deepEqual(records(),[]);
    windowTarget.dispatchEvent(new Event('focus'));
    documentTarget.dispatchEvent(new Event('visibilitychange'));
    await new Promise(resolve=>setTimeout(resolve,10));
    assert.equal(calls,1);
    assert.equal(registryEvents,1);
  } finally {
    stop?.();
    for(const [key,descriptor] of Object.entries(old)){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
    }
    restoreStorage();
  }
});
