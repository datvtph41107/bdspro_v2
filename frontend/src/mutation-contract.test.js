import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeRevocation } from './services/contracts/session.contract.js';
import { decodeNotificationUpdate } from './services/contracts/notification.contract.js';
import { decodeSignInRequired } from './services/contracts/account.contract.js';

test('session revocation permits idempotent zero count but rejects invalid acknowledgement',()=>{
  const response={status:'sessions_revoked',count:0};
  assert.equal(decodeRevocation(response),response);
  for(const count of [-1,1.5,'1',Infinity,undefined,Number.MAX_SAFE_INTEGER+1]){
    assert.throws(()=>decodeRevocation({...response,count}),/unexpected_response/);
  }
  assert.throws(()=>decodeRevocation({...response,status:'ok'}),/unexpected_response/);
});

test('notification update must confirm the requested topic and channel value',()=>{
  const request={topic:'team_invitation',channel:'email',enabled:false};
  const preference={topic:request.topic,group:'Team',label:'Invitation',email:false,inApp:true};
  const response={deliveryAvailable:false,preferences:[preference]};
  assert.equal(decodeNotificationUpdate(response,request),response);
  for(const data of [
    {...response,preferences:[]},
    {...response,preferences:[{...preference,email:true}]},
    {...response,preferences:[{...preference,topic:'other'}]},
    {...response,preferences:[preference,preference]},
  ])assert.throws(()=>decodeNotificationUpdate(data,request),/unexpected_response/);
  assert.throws(()=>decodeNotificationUpdate(response,{...request,channel:'topic'}),/unexpected_response/);
});

test('sign-in-required mutation cannot issue another credential',()=>{
  const response={status:'mfa_disabled',signInRequired:true};
  assert.equal(decodeSignInRequired(response,'mfa_disabled'),response);
  for(const field of ['session','user','accessToken','tokenType']){
    assert.throws(()=>decodeSignInRequired({...response,[field]:null},'mfa_disabled'),/unexpected_response/);
  }
  assert.throws(()=>decodeSignInRequired({...response,signInRequired:false},'mfa_disabled'),/unexpected_response/);
});
