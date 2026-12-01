import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin=process.env.BDS_BROWSER_ORIGIN;
const otherOrigin=process.env.BDS_BROWSER_OTHER_ORIGIN;
for (const value of [origin,otherOrigin]) {
  const u=new URL(value);
  assert.equal(u.protocol,'https:');
  assert.equal(u.hostname,'127.0.0.1');
}
assert.notEqual(origin,otherOrigin);
const emailA='browser-a@example.invalid';
const emailB='browser-b@example.invalid';
const changedEmail='browser-b-updated@example.invalid';
const password='Synthetic browser password 01!';
const prefix='__Host-bdspro-session-';
let stage='startup';
let browser;
const pass=name=>console.log('PASS: browser '+name);
const heading=(p,name)=>p.getByRole('heading',{name,exact:true});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
async function account(p,email) {
  await heading(p,'Account').waitFor();
  // Display name and email can be identical. Select by field, not by value.
  const field=p.locator('dt').filter({hasText:/^Email$/}).locator('xpath=following-sibling::dd[1]');
  await field.waitFor();
  assert.equal(await field.textContent(),email,'account identity mismatch');
}
async function focus(p) {
  await p.bringToFront();
  await p.waitForFunction(()=>document.visibilityState==='visible');
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
}
async function select(p,email) {
  await heading(p,'Continue using BDSPro').waitFor();
  await p.locator('.remembered-row').filter({hasText:email}).getByRole('button',{name:/Continue session/}).click();
  await account(p,email);
}
async function login(p,email,remembered) {
  await heading(p,'Sign in to BDSPro').waitFor();
  await p.locator('input[name=email]').fill(email);
  await p.locator('input[type=password]').fill(password);
  await p.getByLabel('Stay signed in').setChecked(remembered);
  const response=p.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login' && r.request().method()==='POST');
  await button(p,'Sign In').click();
  const res=await response;
  assert.equal(res.status(),200);
  const data=await res.json();
  assert.ok(data.transport==='cookie' && !('accessToken' in data) && !('tokenType' in data),'unexpected credential transport');
  assert.equal(data.session.mode,remembered?'remembered':'short');
  // First sign-in completes real onboarding through UI.
  await p.getByLabel('What is your name?').waitFor();
  await p.getByLabel('What is your name?').fill(email);
  await p.locator('input[name=profile-username]').fill(email===emailA?'browser_a':'browser_b');
  await p.getByRole('radio',{name:'Real estate broker'}).check();
  await button(p,'Continue').click();
  await account(p,email);
  return data.session.id;
}
async function status(p,id) {
  return p.evaluate(async id=>{
    const r=await fetch('/api/v1/auth/session',{headers:{'X-BDSPro-Session':id},cache:'no-store'});
    const d=await r.json();return {code:r.status,body:d};
  },id);
}
try {
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({ignoreHTTPSErrors:true}); // ephemeral test certificate only
  context.setDefaultTimeout(15000);
  await context.route('**/*',route=>{
    const url=route.request().url();
    return url.startsWith(origin+'/') || url.startsWith(otherOrigin+'/') ? route.continue() : route.abort();
  });
  const a=await context.newPage();
  stage='password login and secure cookie';
  await a.goto(origin);
  const idA=await login(a,emailA,true);
  let cookies=await context.cookies(origin);
  const ca=cookies.find(c=>c.name===prefix+idA);
  assert.ok(ca?.httpOnly && ca.secure && ca.sameSite==='Strict' && ca.path==='/' && ca.expires>Date.now()/1000,'remembered cookie flags');
  assert.ok(!(await a.evaluate(()=>document.cookie)).includes(prefix),'credential cookie exposed to JavaScript');
  assert.ok(await a.evaluate(secret=>![localStorage,sessionStorage].some(s=>Object.keys(s).some(k=>(s.getItem(k)||'').includes(secret))),ca.value),'credential in JS storage');
  pass(stage);

  stage='reload and independent tabs';
  await a.reload();await account(a,emailA);
  assert.equal((await status(a,idA)).code,200);
  const b=await context.newPage();
  await b.goto(origin);await select(b,emailA);
  await button(b,'Add account').click();
  const idB=await login(b,emailB,false);
  assert.notEqual(idA,idB);
  await account(a,emailA);await account(b,emailB);
  cookies=await context.cookies(origin);
  const cb=cookies.find(c=>c.name===prefix+idB);
  assert.ok(cb?.httpOnly && cb.secure && cb.sameSite==='Strict' && cb.expires===-1,'short cookie flags');
  assert.ok(cookies.some(c=>c.name===prefix+idA),'other session cookie lost');
  pass(stage);

  stage='switch and continue same session';
  await button(b,'Switch account').click();await select(b,emailA);
  await button(b,'Switch account').click();await select(b,emailB);
  assert.equal((await status(b,idB)).body.session.id,idB);
  pass(stage);

  stage='cross-origin request rejected';
  const evil=await context.newPage();await evil.goto(otherOrigin);
  const blocked=await evil.evaluate(async ({origin,id})=>{
    try {
      const r=await fetch(origin+'/api/v1/auth/logout',{method:'POST',credentials:'include',headers:{'X-BDSPro-Session':id}});
      return !r.ok;
    } catch { return true; }
  },{origin,id:idA});
  assert.ok(blocked,'cross-origin logout accepted');
  assert.equal((await status(a,idA)).code,200);
  await evil.close();pass(stage);

  stage='network failure is not logout';
  await a.route('**/api/v1/auth/session',route=>route.abort());
  await focus(a);
  await a.getByText('Cannot verify session right now.',{exact:false}).waitFor();
  await account(a,emailA);
  await a.unroute('**/api/v1/auth/session');
  await focus(a);
  await a.getByText('Cannot verify session right now.',{exact:false}).waitFor({state:'hidden'});
  pass(stage);

  stage='logout propagates to same-session tab only';
  const mirror=await context.newPage();await mirror.goto(origin);await select(mirror,emailA);
  await a.bringToFront();
  await button(a,'Đăng xuất').click();
  await heading(a,'Continue using BDSPro').waitFor();
  await focus(mirror);
  await mirror.getByRole('alertdialog').waitFor();
  assert.equal((await status(b,idA)).code,401);
  assert.equal((await status(b,idB)).code,200);
  await account(b,emailB);
  assert.ok(!(await context.cookies(origin)).some(c=>c.name===prefix+idA),'logout cookie not cleared');
  pass(stage);

  stage='idle expiry requires new authentication';
  await b.bringToFront();
  const expired=await b.evaluate(async id=>{
    const r=await fetch('/__gate/expire',{method:'POST',headers:{'X-BDSPro-Session':id}});
    return r.status;
  },idB);
  assert.equal(expired,204);
  await focus(b);
  await b.getByRole('alertdialog').waitFor();
  assert.equal((await status(b,idB)).code,401);
  await b.getByRole('alertdialog').getByRole('button',{name:'Sign In',exact:true}).click();
  await heading(b,'Sign in to BDSPro').waitFor();
  await b.locator('input[name=email]').fill('BROWSER_B');
  await b.locator('input[type=password]').fill(password);
  const response=b.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login' && r.request().method()==='POST');
  await button(b,'Sign In').click();
  const res=await response;
  assert.equal(res.status(),200);
  const newId=(await res.json()).session.id;
  assert.notEqual(newId,idB);
  await account(b,emailB);
  assert.equal((await status(b,newId)).code,200);
  assert.equal((await status(b,idB)).code,401);
  pass(stage);

  stage='email change link delivered and explicit confirmation';
  const before=await b.evaluate(async id=>(await (await fetch('/api/v1/me',{headers:{'X-BDSPro-Session':id}})).json()).id,newId);
  await button(b,'Update Email Address').click();
  await b.getByLabel('New email',{exact:true}).fill(changedEmail);
  await b.getByLabel('Current password',{exact:true}).fill(password);
  const requested=b.waitForResponse(r=>r.url()===origin+'/api/v1/me/email/change/request' && r.request().method()==='POST');
  await button(b,'Send verification link').click();
  const sent=await requested;
  assert.equal(sent.status(),202);
  const sentBody=await sent.json();
  assert.equal(sentBody.newEmail,changedEmail);
  assert.ok(sentBody.expiresIn>0 && sentBody.expiresIn<=600);
  assert.ok(!('linkToken' in sentBody) && !('token' in sentBody),'link token in request response');
  await heading(b,'Check your new email').waitFor();
  const mailbox=await context.newPage();
  await mailbox.goto(otherOrigin+'/__gate/mailbox');
  const href=await mailbox.getByRole('link',{name:'Verify Email'}).getAttribute('href');
  const target=new URL(href);
  const proof=new URLSearchParams(target.hash.slice(1)).get('token');
  assert.equal(target.origin,origin);
  assert.ok(proof);
  // A separate browser context has the mailed link but not the issuing cookie.
  const isolated=await browser.newContext({ignoreHTTPSErrors:true});
  try {
    await isolated.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const stranger=await isolated.newPage();
    await stranger.goto(href);
    await heading(stranger,'Confirm your new email').waitFor();
    assert.equal(await button(stranger,'Confirm and update email').isEnabled(),false);
  } finally { await isolated.close(); }
  await mailbox.getByRole('link',{name:'Verify Email'}).click();
  await heading(mailbox,'Confirm your new email').waitFor();
  assert.equal(new URL(mailbox.url()).hash,'');
  assert.ok(await mailbox.evaluate(secret=>![localStorage,sessionStorage].some(s=>Object.keys(s).some(k=>(s.getItem(k)||'').includes(secret))),proof),'email proof in storage');
  // GET/opening the link is not consent and must not mutate the account.
  assert.equal((await status(b,newId)).code,200);
  const current=await b.evaluate(async id=>(await (await fetch('/api/v1/me',{headers:{'X-BDSPro-Session':id}})).json()).email,newId);
  assert.equal(current,emailB);
  const verified=mailbox.waitForResponse(r=>r.url()===origin+'/api/v1/me/email/change/verify' && r.request().method()==='POST');
  await button(mailbox,'Confirm and update email').click();
  assert.equal((await verified).status(),200);
  await heading(mailbox,'Your email address has been updated!').waitFor();
  assert.equal((await status(b,newId)).code,401);
  assert.ok(!(await context.cookies(origin)).some(c=>c.name===prefix+newId));
  pass(stage);

  stage='email change preserves identity and requires fresh login';
  await mailbox.goto(origin);
  await heading(mailbox,'Continue using BDSPro').waitFor();
  // The changed address is remembered but cannot continue without a new login.
  const row=mailbox.locator('.remembered-row').filter({hasText:changedEmail});
  await row.waitFor();
  assert.equal(await row.getByRole('button',{name:/Continue session/}).count(),0);
  // The expired-account action's accessible name contains its email and
  // status, not a generic "Sign in" label.
  await row.getByRole('button').filter({hasText:changedEmail}).click();
  await heading(mailbox,'Sign in to BDSPro').waitFor();
  assert.equal(await mailbox.locator('input[name=email]').inputValue(),changedEmail);
  await mailbox.locator('input[name=email]').fill('browser_b');
  await mailbox.locator('input[type=password]').fill(password);
  const fresh=mailbox.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login' && r.request().method()==='POST');
  await button(mailbox,'Sign In').click();
  const loggedIn=await fresh;
  assert.equal(loggedIn.status(),200);
  const updated=await loggedIn.json();
  assert.equal(updated.user.id,before);
  assert.equal(updated.user.email,changedEmail);
  assert.notEqual(updated.session.id,newId);
  await account(mailbox,changedEmail);
  pass(stage);
  await context.close();
} catch {
  // Avoid printing Playwright call logs, response bodies, cookie values or passwords.
  console.error('FAIL: browser '+stage);
  process.exitCode=1;
} finally {
  await browser?.close();
}
