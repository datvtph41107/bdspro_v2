import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeSession, decodeSessions } from '../../src/schemas/session.schema.ts';
import { decodeSecurityHistory, decodeAccountExport, decodeEmailChangeRequest, decodeEmailChangeVerification, decodeSignInRequired } from '../../src/schemas/account.schema.ts';
import { decodeReauthentication, decodeResetLink, decodePasswordReset, decodeRegistrationTiming } from '../../src/schemas/auth.schema.ts';

const date='2026-01-01T00:00:00Z';
const session={id:'42',mode:'short',authMethod:'password',secondFactor:'',userAgent:'',current:true,idleTimeoutSeconds:1800,createdAt:date,authenticatedAt:date,lastSeenAt:date,idleExpiresAt:date,expiresAt:date};
const reject=(decoder,values)=>{for(const value of values)assert.throws(()=>decoder(value),{message:'unexpected_response'})};

test('session endpoints validate fields consumed by UI and exact identity',()=>{
  const active={status:'active',session};
  assert.deepEqual(decodeSession(active),active);
  reject(decodeSession,[null,{status:'active',session:{...session,id:42}},{status:'active',session:{...session,current:false}},{status:'active',session:{...session,userAgent:null}},{status:'active',session:{...session,expiresAt:'invalid'}}]);
  const list={sessions:[session,{...session,id:'43',current:false}]};
  assert.deepEqual(decodeSessions(list),list);
  assert.deepEqual(decodeSessions({sessions:[]}),{sessions:[]});
  reject(decodeSessions,[{sessions:[null]},{sessions:[session,session]},{sessions:[session,{...session,id:'43'}]},{sessions:[{...session,idleTimeoutSeconds:0}]}]);
});

test('history and export reject malformed events before rendering or downloading',()=>{
  const event={event:'mfa.enabled',occurredAt:date};
  const history={events:[event]};
  assert.deepEqual(decodeSecurityHistory(history),history);
  reject(decodeSecurityHistory,[{events:[null]},{events:[{...event,event:12}]},{events:[{...event,occurredAt:12}]}]);
  const data={data:{account:{id:'42',email:'test@example.invalid'},exportedAt:date},recentSecurityEvents:[event]};
  assert.deepEqual(decodeAccountExport(data),data);
  reject(decodeAccountExport,[{...data,recentSecurityEvents:[{}]},{...data,data:{account:{id:42,email:'test@example.invalid'},exportedAt:date}}]);
});

test('email and password actions require server success contracts',()=>{
  const request={status:'email_change_verification_required',newEmail:'test@example.invalid',expiresIn:600,retryAfter:60};
  const verified={status:'email_changed',email:request.newEmail,signInRequired:true};
  const changed={status:'password_changed',signInRequired:true};
  assert.deepEqual(decodeEmailChangeRequest(request),request);
  assert.deepEqual(decodeEmailChangeVerification(verified),verified);
  assert.deepEqual(decodeSignInRequired(changed,'password_changed'),changed);
  reject(decodeEmailChangeRequest,[{...request,newEmail:null},{...request,retryAfter:-1},{...request,status:'ok'}]);
  reject(decodeEmailChangeVerification,[{...verified,signInRequired:false},{...verified,email:undefined}]);
  reject(value=>decodeSignInRequired(value,'password_changed'),[{status:'ok'},null,{...changed,signInRequired:false}]);
});

test('reauthentication and reset proof decoding never accepts arbitrary success bodies',()=>{
  const proof={status:'reauthenticated',reauthToken:'synthetic-proof',expiresIn:300};
  assert.deepEqual(decodeReauthentication(proof),proof);
  reject(decodeReauthentication,[{...proof,reauthToken:''},{...proof,expiresIn:0},{...proof,status:'ok'}]);
  assert.deepEqual(decodeResetLink({status:'reset_link_valid'}),{status:'reset_link_valid'});
  assert.deepEqual(decodePasswordReset({status:'password_reset'}),{status:'password_reset'});
  reject(decodeResetLink,[{},null,{status:'password_reset'}]);
  reject(decodePasswordReset,[{},null,{status:'reset_link_valid'}]);
  reject(decodeRegistrationTiming,[{expiresAt:12,resendUntil:24}]);
});
