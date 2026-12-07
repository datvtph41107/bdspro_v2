import test from 'node:test';
import assert from 'node:assert/strict';
import { pendingRegistration, savePendingRegistration } from '../../src/core/security/registrationProof.ts';

test('registration storage retains only browser-bound proof metadata within its deadline',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),store=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value),
  }});
  try{
    const now=Date.now(),email='a@example.invalid';
    const proof={email,browserToken:'fixture',expiresAt:now-1000,until:now+60000};
    savePendingRegistration({...proof,password:'never-store-this',code:'123456'});
    assert.deepEqual(pendingRegistration(' A@example.invalid '),proof);
    assert.equal([...store.values()][0].includes('never-store-this'),false);
    assert.equal(pendingRegistration('b@example.invalid'),null);
    savePendingRegistration(null);
    savePendingRegistration({...proof,until:now-100});
    assert.deepEqual(pendingRegistration(email),proof);
    for(const invalid of [{...proof,browserToken:''},{...proof,until:String(proof.until)},{...proof,expiresAt:proof.until+1},{...proof,until:now-1}]){
      store.set('bdspro.local.registration.'+email,JSON.stringify(invalid));
      assert.equal(pendingRegistration(email),null);
    }
  }finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage}
});
