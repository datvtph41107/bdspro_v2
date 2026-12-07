import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeCookieLogin, decodePrimaryLogin, decodeGoogleStart } from '../../src/schemas/auth.schema.ts';
import { decodeWorkspaceAccess, decodeWorkspaceChange, decodeInvitationResponse } from '../../src/schemas/workspace.schema.ts';

const date='2026-01-01T00:00:00Z';
const session={id:'42',mode:'short',authMethod:'password',secondFactor:'',userAgent:'',current:true,idleTimeoutSeconds:1800,createdAt:date,authenticatedAt:date,lastSeenAt:date,idleExpiresAt:date,expiresAt:date};
const login={transport:'cookie',session,expiresAt:date,user:{id:'7',email:'a@example.invalid',displayName:'',emailVerified:true,hasPassword:true}};
test('cookie issuance rejects incomplete identity and bearer credentials',()=>{
  assert.deepEqual(decodeCookieLogin(login),login);
  assert.deepEqual(decodePrimaryLogin(login),login);
  for(const value of [{...login,transport:undefined},{...login,user:{}},{...login,session:{...session,current:false}},{...login,expiresAt:'2026-01-02T00:00:00Z'},{...login,accessToken:'fixture'},{...login,loginProof:'fixture'}]){
    assert.throws(()=>decodeCookieLogin(value),/unexpected_response/);
  }
  const challenge={status:'mfa_required',loginProof:'A'.repeat(43),expiresIn:300};
  assert.deepEqual(decodePrimaryLogin(challenge),challenge);
  assert.throws(()=>decodeCookieLogin(challenge),/unexpected_response/);
});
test('OAuth start accepts only the provider authorization endpoint',()=>{
  const data={authorizationUrl:'https://accounts.google.com/o/oauth2/v2/auth?state=fixture',browserToken:'fixture',expiresIn:'600'};
  assert.deepEqual(decodeGoogleStart(data),data);
  for(const authorizationUrl of ['https://evil.invalid/?state=fixture','https://accounts.google.com/?state=fixture','https://accounts.google.com/o/oauth2/v2/auth','https://x@accounts.google.com/o/oauth2/v2/auth?state=fixture','not a URL']){
    assert.throws(()=>decodeGoogleStart({...data,authorizationUrl}),/invalid_google_authorization_url/);
  }
  assert.throws(()=>decodeGoogleStart({...data,browserToken:null}),/unexpected_response/);
});
test('workspace writes require the action-specific server status',()=>{
  assert.deepEqual(decodeWorkspaceAccess({status:'workspace_access_active',teamAccessExpiresAt:date}),{status:'workspace_access_active',teamAccessExpiresAt:date});
  assert.throws(()=>decodeWorkspaceAccess({status:'workspace_access_active',teamAccessExpiresAt:'bad'}),/unexpected_response/);
  assert.deepEqual(decodeWorkspaceChange({status:'workspace_updated'},'rename'),{status:'workspace_updated'});
  assert.throws(()=>decodeWorkspaceChange({status:'workspace_updated'},'revoke_team_sessions'),/unexpected_response/);
  assert.deepEqual(decodeInvitationResponse({status:'invitation_accepted'},'accept'),{status:'invitation_accepted'});
  assert.throws(()=>decodeInvitationResponse({status:'invitation_accepted'},'decline'),/unexpected_response/);
});
