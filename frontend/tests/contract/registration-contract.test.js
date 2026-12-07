import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeRegistrationTiming, decodeRegistrationDelivery, decodeRegistrationStatus, decodeVerifiedRegistration } from '../../src/schemas/auth.schema.ts';

test('registration deadlines preserve server values and reject invalid response timing',()=>{
  const expiresAt='2026-12-01T00:10:00Z',resendUntil='2026-12-01T01:00:00Z';
  assert.deepEqual(decodeRegistrationTiming({expiresAt,resendUntil}),{expiresAt:Date.parse(expiresAt),until:Date.parse(resendUntil)});
  for(const value of [null,{}, {expiresAt:'invalid',resendUntil},{expiresAt:resendUntil,resendUntil:expiresAt}]) {
    assert.throws(()=>decodeRegistrationTiming(value),/unexpected_response/);
  }
});

test('registration delivery and completion have distinct response contracts',()=>{
  const data={status:'verification_required',expiresAt:'2026-12-01T00:10:00Z',resendUntil:'2026-12-01T01:00:00Z',retryAfter:60};
  assert.deepEqual(decodeRegistrationDelivery(data,['verification_required']),{
    ...decodeRegistrationTiming(data),status:data.status,retryAfter:data.retryAfter,
  });
  assert.throws(()=>decodeRegistrationDelivery({...data,retryAfter:-1},['verification_required']),/unexpected_response/);
  assert.throws(()=>decodeRegistrationDelivery({...data,status:'delivery_failed'},['verification_required']),/unexpected_response/);
  assert.equal(decodeRegistrationStatus({status:'account_verified'}).status,'account_verified');
  assert.throws(()=>decodeRegistrationStatus({status:'ok'}),/unexpected_response/);
  const user={id:'1',email:'a@example.invalid',displayName:'',emailVerified:true,hasPassword:true};
  assert.deepEqual(decodeVerifiedRegistration(user,user.email),user);
  for(const invalid of [{...user,emailVerified:false},{...user,hasPassword:false},{...user,session:{}},{...user,email:'b@example.invalid'}]){
    assert.throws(()=>decodeVerifiedRegistration(invalid,user.email),/unexpected_response/);
  }
});
