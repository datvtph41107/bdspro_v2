import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { measureNotificationNavigation } from './navigation-performance.mjs';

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
const googleEmail='bdspro-browser-gate-google-only@gmail.com';
const googleChangedEmail='browser-google-updated@example.invalid';
const password='Synthetic browser password 01!';
const prefix='__Host-bdspro-session-';
let stage='startup';
let browser;
const pass=name=>console.log('PASS: browser '+name);
const heading=(p,name)=>p.getByRole('heading',{name,exact:true});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const candidate=(p,email)=>p.getByRole('group',{name:email,exact:true});
async function menuAction(p,name){
  const menu=p.getByLabel('Account menu',{exact:true});
  await menu.waitFor();
  if(!await menu.evaluate(node=>node.parentElement.open))await menu.click();
  await button(p,name).click();
}
async function securitySettings(p){
  const action=p.getByRole('button',{name:/^(Enable 2FA|Manage 2FA|View 2FA Settings)$/});
  await action.click();
  await heading(p,'Two-factor authentication settings').waitFor();
}
async function account(p,email) {
  await heading(p,'Account').waitFor();
  const field=p.getByLabel('Email',{exact:true});
  await field.waitFor();
  assert.equal(await field.inputValue(),email,'account identity mismatch');
}
async function focus(p) {
  await p.bringToFront();
  await p.waitForFunction(()=>document.visibilityState==='visible');
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
}
async function select(p,email) {
  await heading(p,'Continue using BDSPro').waitFor();
  await candidate(p,email).getByRole('button',{name:/Active session/}).click();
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
  const context=await browser.newContext({ignoreHTTPSErrors:true,locale:'en-US'}); // ephemeral test certificate only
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

  stage='navigation preserves current authenticated visit';
  const nav=a.getByRole('navigation',{name:'Account settings',exact:true});
  await nav.getByRole('link',{name:'Profile',exact:true}).click();
  await heading(a,'Profile').waitFor();
  const draft=a.locator('input[name=display-name]');
  await draft.fill('Unsaved navigation draft');
  const baseline=await a.evaluate(()=>{
    window.__navGate={header:document.querySelector('header'),field:document.querySelector('input[name=display-name]')};
    return performance.timeOrigin;
  });
  let documentRequests=0;
  const countDocs=req=>{if(req.isNavigationRequest()&&req.resourceType()==='document')documentRequests++};
  a.on('request',countDocs);
  await nav.getByRole('link',{name:'Profile',exact:true}).click();
  for(const path of ['/sign-in','/sign-up','/continue','/forgot-password']) {
    // Inject a history destination without loading a document, then exercise
    // the BrowserRouter POP admission path used by Back and Forward.
    await a.evaluate(path=>{
      const state={...history.state,key:'nav-gate-'+path,idx:(history.state?.idx??0)+1};
      history.pushState(state,'',path);
      dispatchEvent(new PopStateEvent('popstate',{state}));
    },path);
    await a.waitForURL(origin+'/account/profile');
    assert.equal(await draft.inputValue(),'Unsaved navigation draft');
    assert.ok(await a.evaluate(()=>window.__navGate.header===document.querySelector('header')&&window.__navGate.field===document.querySelector('input[name=display-name]')),'rejected navigation remounted the shell or view');
    assert.equal(await heading(a,'Sign in to BDSPro').count(),0);
    assert.equal(await heading(a,'Create BDSPro account').count(),0);
  }
  assert.equal(await a.evaluate(()=>performance.timeOrigin),baseline);
  await nav.getByRole('link',{name:'Account',exact:true}).click();
  await account(a,emailA);
  await a.goBack();
  await heading(a,'Profile').waitFor();
  await a.goForward();
  await account(a,emailA);
  assert.ok(await a.evaluate(()=>window.__navGate.header===document.querySelector('header')),'ordinary navigation remounted the shell');
  assert.equal(documentRequests,0,'internal navigation loaded a document');
  a.off('request',countDocs);
  // Direct address entry is a new document: restore the durable route, not
  // unsaved React state, and confirm the session again before rendering it.
  await nav.getByRole('link',{name:'Profile',exact:true}).click();
  await heading(a,'Profile').waitFor();
  await a.goto(origin+'/sign-up');
  await heading(a,'Profile').waitFor();
  assert.equal(new URL(a.url()).pathname,'/account/profile');
  await a.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('link',{name:'Account',exact:true}).click();
  await account(a,emailA);
  pass(stage);

  stage='full document guest URL retains exact selected account and waits for profile';
  await a.goto(origin+'/account/');
  await account(a,emailA);
  await a.waitForURL(origin+'/account');
  for(const path of ['/continue','/sign-in','/sign-up']) {
    await a.goto(origin+path);
    await a.waitForURL(origin+'/account');
    await account(a,emailA);
  }
  {
    // Simulate a missing shared registry entry, not a missing credential.
    // Restoration is allowed only by fresh profile confirmation.
    await a.evaluate(id=>localStorage.removeItem('bdspro.local.session.v3.'+id),idA);
    let release;
    const gate=new Promise(resolve=>{release=resolve});
    const url=origin+'/api/v1/me/profile';
    const delay=async route=>{
      if(route.request().method()==='GET')await gate;
      return route.continue();
    };
    await a.route(url,delay);
    try {
      const request=a.waitForRequest(r=>r.url()===url&&r.method()==='GET');
      await a.goto(origin+'/continue');
      assert.equal((await request).headers()['x-bdspro-session'],idA);
      await a.waitForURL(origin+'/account');
      await a.getByRole('status').filter({hasText:"Checking account information…"}).waitFor();
      assert.equal(await a.getByLabel('Email',{exact:true}).count(),0);
      assert.equal(await heading(a,'Continue using BDSPro').count(),0);
      release();
      await account(a,emailA);
    } finally {release();await a.unroute(url,delay);}
  }
  pass(stage);

  stage='initial notification loading renders a neutral structural skeleton';
  {
    const url=origin+'/api/v1/me/notification-preferences';
    let release;
    const gate=new Promise(resolve=>{release=resolve});
    const delay=async route=>{if(route.request().method()==='GET')await gate;return route.continue()};
    await a.route(url,delay);
    try {
      const started=a.waitForRequest(r=>r.url()===url&&r.method()==='GET');
      await a.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('link',{name:'Notifications',exact:true}).click();
      await started;
      const skeleton=a.locator('[data-variant="skeleton"] [data-shape="table"]');
      await skeleton.waitFor();
      assert.equal(await skeleton.getAttribute('aria-hidden'),'true');
      assert.equal(await skeleton.locator('button,input,a,[tabindex]').count(),0);
      assert.equal(await a.getByRole('table').count(),0);
      await a.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await skeleton.locator('span').first().evaluate(node=>getComputedStyle(node).animationName),'none');
      release();
      await a.getByRole('table').waitFor();
      assert.equal(await skeleton.count(),0);
    } finally {release();await a.unroute(url,delay);await a.emulateMedia({reducedMotion:null});}
    await a.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('link',{name:'Account',exact:true}).click();
    await account(a,emailA);
  }
  pass(stage);

  stage='notifications refresh preserves confirmed display only';
  await a.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('link',{name:'Notifications',exact:true}).click();
  await heading(a,'Notifications').waitFor();
  const table=a.getByRole('table');
  await table.waitFor();
  const checkbox=table.getByRole('checkbox').first();
  await checkbox.waitFor();
  const checked=await checkbox.isChecked();
  await a.evaluate(()=>{window.__notificationTable=document.querySelector('table')});
  const notificationURL=origin+'/api/v1/me/notification-preferences';
  let release,started;
  const gate=new Promise(resolve=>{release=resolve});
  const intercepted=new Promise(resolve=>{started=resolve});
  let reads=0;
  const delayRead=async route=>{
    if(route.request().method()!=='GET')return route.continue();
    reads++;started();await gate;return route.continue();
  };
  await a.route(notificationURL,delayRead);
  try {
    await button(a,'Refresh').click();
    await intercepted;
    await a.waitForFunction(()=>document.querySelector('table input[type=checkbox]')?.disabled===true);
    assert.equal(await table.count(),1);
    assert.equal(await checkbox.isChecked(),checked);
    assert.equal(await a.evaluate(()=>window.__notificationTable===document.querySelector('table')),true);
    assert.equal(await button(a,'Refresh').isDisabled(),true);
    const response=a.waitForResponse(r=>r.url()===notificationURL&&r.request().method()==='GET');
    release();
    assert.equal((await response).status(),200);
    await a.waitForFunction(()=>document.querySelector('table input[type=checkbox]')?.disabled===false);
    assert.equal(reads,1);
    assert.equal(await a.evaluate(()=>window.__notificationTable===document.querySelector('table')),true);
  } finally {release();await a.unroute(notificationURL,delayRead);}
  await a.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('link',{name:'Account',exact:true}).click();
  await account(a,emailA);
  pass(stage);

  if (process.env.BDS_PERF_ITERATIONS) {
    stage='optional warm navigation performance observation';
    await measureNotificationNavigation(a,Number(process.env.BDS_PERF_ITERATIONS));
    pass(stage);
  }

  stage='reload and independent tabs';
  await a.reload();await account(a,emailA);
  assert.equal((await status(a,idA)).code,200);
  const b=await context.newPage();
  await b.goto(origin);
  await heading(b,'Continue using BDSPro').waitFor();
  assert.equal(new URL(b.url()).search,'');
  await select(b,emailA);
  await menuAction(b,'Add account');
  await heading(b,'Sign in to BDSPro').waitFor();
  const loginTimeOrigin=await b.evaluate(()=>performance.timeOrigin);
  await b.locator('input[name=email]').fill('unsaved@example.invalid');
  await b.evaluate(()=>{
    const state={...history.state,key:'obsolete-auth-query'};
    history.pushState(state,'','/sign-in?authFlowId=untrusted');
    dispatchEvent(new PopStateEvent('popstate',{state}));
  });
  await b.waitForURL(origin+'/sign-in');
  assert.equal(await b.locator('input[name=email]').inputValue(),'unsaved@example.invalid');
  assert.equal(await b.evaluate(()=>performance.timeOrigin),loginTimeOrigin);
  await button(b,'Back to your accounts').click();
  await heading(b,'Continue using BDSPro').waitFor();
  assert.equal(new URL(b.url()).search,'');
  await select(b,emailA);
  assert.equal((await status(b,idA)).code,200);
  await menuAction(b,'Add account');
  await b.reload();
  await heading(b,'Sign in to BDSPro').waitFor();
  assert.equal(new URL(b.url()).search,'');
  await button(b,'Create free account').click();
  await heading(b,'Create BDSPro account').waitFor();
  assert.equal(await button(b,'Back to your accounts').count(),0);
  await b.getByRole('button',{name:/^Sign in$/i}).click();
  await heading(b,'Sign in to BDSPro').waitFor();
  await button(b,'Back to your accounts').click();
  await select(b,emailA);
  // Simulate lost browser metadata without touching the HttpOnly cookie.
  await b.evaluate(()=>{for(const key of Object.keys(localStorage))if(key.startsWith('bdspro.local.session.v3.'))localStorage.removeItem(key)});
  await menuAction(b,'Add account');
  await heading(b,'Sign in to BDSPro').waitFor();
  await button(b,'Back to your accounts').click();
  await select(b,emailA);
  assert.equal((await status(b,idA)).code,200);
  await menuAction(b,'Add account');
  const idB=await login(b,emailB,false);
  assert.notEqual(idA,idB);
  await account(a,emailA);await account(b,emailB);
  cookies=await context.cookies(origin);
  const cb=cookies.find(c=>c.name===prefix+idB);
  assert.ok(cb?.httpOnly && cb.secure && cb.sameSite==='Strict' && cb.expires===-1,'short cookie flags');
  assert.ok(cookies.some(c=>c.name===prefix+idA),'other session cookie lost');
  pass(stage);

  stage='independent tab address entry does not switch accounts';
  for(const [page,email,id] of [[a,emailA,idA],[b,emailB,idB]]) {
    const confirmed=page.waitForRequest(r=>r.url()===origin+'/api/v1/me/profile'&&r.method()==='GET');
    await page.goto(origin+'/continue');
    assert.equal((await confirmed).headers()['x-bdspro-session'],id);
    await page.waitForURL(origin+'/account');
    await account(page,email);
  }
  const fresh=await context.newPage();
  await fresh.goto(origin+'/continue');
  await heading(fresh,'Continue using BDSPro').waitFor();
  await select(fresh,emailB);
  await account(a,emailA);
  await account(b,emailB);
  await fresh.close();
  pass(stage);

  stage='switch and continue same session';
  await menuAction(b,'Switch account');await select(b,emailA);
  await menuAction(b,'Switch account');await select(b,emailB);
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
  await menuAction(a,'Sign out');
  await heading(a,'Continue using BDSPro').waitFor();
  await candidate(a,emailB).getByRole('button',{name:/Active session/}).waitFor();
  assert.equal(await candidate(a,emailA).count(),0);
  await button(a,'Sign in with a different account').click();
  await button(a,'Back to your accounts').click();
  await candidate(a,emailB).getByRole('button',{name:/Active session/}).waitFor();
  assert.equal(await candidate(a,emailA).count(),0);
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
  await b.getByLabel('Email',{exact:true}).fill(changedEmail);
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
  await mailbox.goto(otherOrigin+'/__gate/mailbox?recipient='+encodeURIComponent(changedEmail));
  const href=await mailbox.getByRole('link',{name:'Verify Email'}).getAttribute('href');
  const target=new URL(href);
  const proof=new URLSearchParams(target.hash.slice(1)).get('token');
  assert.equal(target.origin,origin);
  assert.ok(proof);
  // A separate browser context has the mailed link but not the issuing cookie.
  const isolated=await browser.newContext({ignoreHTTPSErrors:true,locale:'en-US'});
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
  await mailbox.goto(origin+'/continue');
  await heading(mailbox,'Sign in to BDSPro').waitFor();
  assert.equal(await candidate(mailbox,changedEmail).count(),0);
  assert.equal(await button(mailbox,'Back to your accounts').count(),0);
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

  stage='password account cannot use current mailbox instead of password';
  const blockedMailbox=await mailbox.evaluate(async id=>{
    const r=await fetch('/api/v1/me/email/change/reauth',{method:'POST',headers:{'X-BDSPro-Session':id}});
    return {code:r.status,status:(await r.json()).status};
  },updated.session.id);
  assert.deepEqual(blockedMailbox,{code:409,status:'mailbox_reauth_unavailable'});
  pass(stage);

  // Synthetic provider assertion supplied by the test-only harness. The
  // production loginGoogle and cookie middleware issue actual credentials.
  // Seed only the public registry metadata (not the cookie or token).
  // This deliberately does not exercise external Google OAuth exchange.
  async function googleFixture(page) {
    const data=await page.evaluate(async ()=>{
      const r=await fetch('/__gate/google-login',{method:'POST',headers:{'X-BDSPro-Transport':'cookie'}});
      if(!r.ok) return {code:r.status};
      const d=await r.json();
      const record={id:d.session.id,createdAt:d.session.createdAt,mode:d.session.mode,
        user:{id:d.user.id,email:d.user.email,displayName:d.user.displayName}};
      localStorage.setItem('bdspro.local.session.v3.'+record.id,JSON.stringify(record));
      return {code:r.status,transport:d.transport,hasToken:'accessToken' in d,user:d.user,session:d.session};
    });
    assert.equal(data.code,200);
    assert.equal(data.transport,'cookie');
    assert.equal(data.hasToken,false);
    assert.equal(data.user.hasPassword,false);
    return data;
  }
  stage='Google-only fixture session and onboarding';
  const g=await context.newPage();
  await g.goto(origin);
  const google=await googleFixture(g);
  assert.equal(google.user.email,googleEmail);
  const gid=google.session.id;
  assert.ok((await context.cookies(origin)).some(c=>c.name===prefix+gid && c.httpOnly && c.secure));
  await g.goto(origin+'/continue');
  await heading(g,'Continue using BDSPro').waitFor();
  await candidate(g,googleEmail).getByRole('button',{name:/Active session/}).click();
  await g.getByLabel('What is your name?').fill('Browser Google only');
  await g.locator('input[name=profile-username]').fill('browser_google');
  await g.getByRole('radio',{name:'Real estate broker'}).check();
  await button(g,'Continue').click();
  await account(g,googleEmail);
  pass(stage);

  stage='Google-only current mailbox authorization';
  await button(g,'Update Email Address').click();
  await heading(g,'Confirm your current email').waitFor();
  assert.equal(await g.locator('input[type=password]').count(),0);
  const authorization=g.waitForResponse(r=>r.url()===origin+'/api/v1/me/email/change/reauth' && r.request().method()==='POST');
  await button(g,'Send security link').click();
  const authorized=await authorization;
  assert.equal(authorized.status(),202);
  const authorizationBody=await authorized.json();
  assert.equal(authorizationBody.status,'current_email_verification_required');
  assert.ok(authorizationBody.expiresIn>0 && authorizationBody.expiresIn<=300);
  assert.ok(!('reauthToken' in authorizationBody) && !('token' in authorizationBody));
  await heading(g,'Check your current email').waitFor();
  const currentMailbox=await context.newPage();
  await currentMailbox.goto(otherOrigin+'/__gate/mailbox?kind=authorize&recipient='+encodeURIComponent(googleEmail));
  const currentHref=await currentMailbox.getByRole('link',{name:'Continue email change'}).getAttribute('href');
  const currentTarget=new URL(currentHref);
  assert.equal(currentTarget.origin,origin);
  const currentParams=new URLSearchParams(currentTarget.hash.slice(1));
  const currentProof=currentParams.get('token');
  assert.ok(currentProof);
  assert.equal(currentParams.get('session'),gid);
  const strangerContext=await browser.newContext({ignoreHTTPSErrors:true,locale:'en-US'});
  try {
    await strangerContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const stranger=await strangerContext.newPage();
    await stranger.goto(currentHref);
    await heading(stranger,'Enter your new email').waitFor();
    assert.equal(await button(stranger,'Send verification link').isEnabled(),false);
  } finally { await strangerContext.close(); }
  await currentMailbox.getByRole('link',{name:'Continue email change'}).click();
  await heading(currentMailbox,'Enter your new email').waitFor();
  assert.equal(new URL(currentMailbox.url()).hash,'');
  assert.ok(await currentMailbox.evaluate(secret=>![localStorage,sessionStorage].some(s=>Object.keys(s).some(k=>(s.getItem(k)||'').includes(secret))),currentProof),'current mailbox proof in storage');
  await currentMailbox.getByLabel('New email',{exact:true}).fill(googleChangedEmail);
  const requestedGoogle=currentMailbox.waitForResponse(r=>r.url()===origin+'/api/v1/me/email/change/request' && r.request().method()==='POST');
  await button(currentMailbox,'Send verification link').click();
  assert.equal((await requestedGoogle).status(),202);
  await heading(currentMailbox,'Check your new email').waitFor();
  const unchangedGoogle=await g.evaluate(async id=>(await (await fetch('/api/v1/me',{headers:{'X-BDSPro-Session':id}})).json()).email,gid);
  assert.equal(unchangedGoogle,googleEmail);
  pass(stage);

  stage='Google-only new mailbox verification and identity preservation';
  const nextMailbox=await context.newPage();
  await nextMailbox.goto(otherOrigin+'/__gate/mailbox?recipient='+encodeURIComponent(googleChangedEmail));
  const nextHref=await nextMailbox.getByRole('link',{name:'Verify Email'}).getAttribute('href');
  const nextTarget=new URL(nextHref);
  assert.equal(nextTarget.origin,origin);
  const nextParams=new URLSearchParams(nextTarget.hash.slice(1));
  assert.equal(nextParams.get('session'),gid);
  assert.equal(nextParams.get('email'),googleChangedEmail);
  assert.ok(nextParams.get('token') && nextParams.get('token')!==currentProof);
  await nextMailbox.getByRole('link',{name:'Verify Email'}).click();
  await heading(nextMailbox,'Confirm your new email').waitFor();
  assert.equal(new URL(nextMailbox.url()).hash,'');
  assert.equal((await status(g,gid)).code,200);
  const googleVerified=nextMailbox.waitForResponse(r=>r.url()===origin+'/api/v1/me/email/change/verify' && r.request().method()==='POST');
  await button(nextMailbox,'Confirm and update email').click();
  assert.equal((await googleVerified).status(),200);
  await heading(nextMailbox,'Your email address has been updated!').waitFor();
  assert.equal((await status(g,gid)).code,401);
  assert.equal((await status(mailbox,updated.session.id)).code,200);
  assert.ok(!(await context.cookies(origin)).some(c=>c.name===prefix+gid));
  const googleFresh=await googleFixture(nextMailbox);
  assert.equal(googleFresh.user.id,google.user.id);
  assert.equal(googleFresh.user.email,googleChangedEmail);
  assert.equal(googleFresh.user.username,'browser_google');
  assert.notEqual(googleFresh.session.id,gid);
  await nextMailbox.goto(origin);
  await select(nextMailbox,googleChangedEmail);
  assert.equal((await status(nextMailbox,googleFresh.session.id)).code,200);
  pass(stage);
  stage='MFA settings for passwordless non-MFA account';
  await securitySettings(nextMailbox);
  await heading(nextMailbox,'Two-factor authentication settings').waitFor();
  await nextMailbox.getByText('Two-factor authentication is not enabled',{exact:true}).waitFor();
  await nextMailbox.getByText('Set a BDSPro password before configuring two-factor authentication.',{exact:true}).waitFor();
  await button(nextMailbox,'Back to account').click();
  await account(nextMailbox,googleChangedEmail);
  pass(stage);
  await context.close();

  stage='MFA login challenge and recovery completion';
  const mfaContext=await browser.newContext({ignoreHTTPSErrors:true,locale:'en-US'});
  try {
    await mfaContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const m=await mfaContext.newPage();
    const mfaEmail='browser-mfa@example.invalid';
    const primary=async()=>{
      await heading(m,'Sign in to BDSPro').waitFor();
      await m.locator('input[name=email]').fill(mfaEmail);
      await m.locator('input[type=password]').fill(password);
      await m.getByLabel('Stay signed in').setChecked(true);
      const response=m.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login' && r.request().method()==='POST');
      await button(m,'Sign In').click();
      const res=await response;
      assert.equal(res.status(),202);
      const data=await res.json();
      const body=res.request().postDataJSON();
      assert.equal(data.status,'mfa_required');
      assert.ok(!data.session&&!data.user&&!data.accessToken);
      await heading(m,'Two-factor authentication').waitFor();
      assert.ok(!(await mfaContext.cookies(origin)).some(c=>c.name.startsWith(prefix)));
      assert.ok(await m.evaluate(secrets=>![localStorage,sessionStorage].some(s=>Object.keys(s).some(k=>secrets.some(v=>(s.getItem(k)||'').includes(v)))),[data.loginProof,body.browserToken,password]));
      return { proof:data.loginProof, browser:body.browserToken };
    };
    await m.goto(origin+'/sign-in');
    const canceled=await primary();
    await button(m,'Cancel and sign in again').click();
    const refreshed=await primary();
    assert.notEqual(canceled.browser,refreshed.browser);
    await m.reload();
    await heading(m,'Sign in to BDSPro').waitFor();
    const pending=await primary();
    await button(m,'Use a recovery code').click();
    await m.getByLabel('Recovery code',{exact:true}).fill('BBBBBBBBBBBBBBBBBBBBBBBBBA');
    let response=m.waitForResponse(r=>r.url()===origin+'/api/v1/auth/mfa/complete');
    await button(m,'Verify and sign in').click();
    assert.equal((await response).status(),401);
    await m.getByRole('alert').waitFor();
    assert.ok(!(await mfaContext.cookies(origin)).some(c=>c.name.startsWith(prefix)));
    await m.getByLabel('Recovery code',{exact:true}).fill('AAAAAAAAAAAAAAAAAAAAAAAAAA');
    response=m.waitForResponse(r=>r.url()===origin+'/api/v1/auth/mfa/complete');
    await button(m,'Verify and sign in').click();
    const success=await response;
    assert.equal(success.status(),200);
    const data=await success.json();
    assert.equal(data.session.mode,'remembered');
    assert.equal(data.transport,'cookie');
    assert.ok(!('accessToken' in data));
    assert.deepEqual(success.request().postDataJSON(),{loginProof:pending.proof,browserToken:pending.browser,factor:'recovery',code:'AAAAAAAAAAAAAAAAAAAAAAAAAA'});
    await m.getByLabel('What is your name?').fill(mfaEmail);
    await m.locator('input[name=profile-username]').fill('browser_mfa');
    await m.getByRole('radio',{name:'Real estate broker'}).check();
    await button(m,'Continue').click();
    await account(m,mfaEmail);
    const cookie=(await mfaContext.cookies(origin)).find(c=>c.name===prefix+data.session.id);
    assert.ok(cookie?.httpOnly&&cookie.secure&&cookie.sameSite==='Strict');
    assert.ok(await m.evaluate(secrets=>![localStorage,sessionStorage].some(s=>Object.keys(s).some(k=>secrets.some(v=>(s.getItem(k)||'').includes(v)))),[pending.proof,pending.browser,'AAAAAAAAAAAAAAAAAAAAAAAAAA',cookie.value]));
    await m.reload();
    await account(m,mfaEmail);
    pass(stage);

    stage='MFA settings reads active credential and remaining recovery count';
    const read=m.waitForResponse(r=>r.url()===origin+'/api/v1/me/mfa' && r.request().method()==='GET');
    await securitySettings(m);
    await heading(m,'Two-factor authentication settings').waitFor();
    const snapshot=await read;
    assert.equal(snapshot.status(),200);
    assert.deepEqual(await snapshot.json(),{enabled:true,passwordConfigured:true,recoveryCodesRemaining:0,managementAvailable:true});
    await m.getByText('Two-factor authentication is enabled',{exact:true}).waitFor();
    await m.getByText('No unused recovery codes remain. Keep access to your authenticator.',{exact:true}).waitFor();
    const statusRefresh=m.waitForResponse(r=>r.url()===origin+'/api/v1/me/mfa');
    await button(m,'Refresh').click();
    assert.equal((await statusRefresh).status(),200);
    await m.getByText('Two-factor authentication is enabled',{exact:true}).waitFor();
    await button(m,'Back to account').click();
    await account(m,mfaEmail);
    pass(stage);
  } finally { await mfaContext.close(); }

  stage='authenticator enrollment via real browser and HTTP';
  const setupContext=await browser.newContext({ignoreHTTPSErrors:true,locale:'en-US'});
  try {
    await setupContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const s=await setupContext.newPage();
    const setupEmail='browser-enrollment@example.invalid';
    await s.goto(origin+'/sign-in');
    await heading(s,'Sign in to BDSPro').waitFor();
    await s.locator('input[name=email]').fill(setupEmail);
    await s.locator('input[type=password]').fill(password);
    const initialLogin=s.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login');
    await button(s,'Sign In').click();
    const initialData=await (await initialLogin).json();
    const setupSession=initialData.session.id;
    await s.getByLabel('What is your name?').fill(setupEmail);
    await s.locator('input[name=profile-username]').fill('browser_enrollment');
    await s.getByRole('radio',{name:'Real estate broker'}).check();
    await button(s,'Continue').click();
    await account(s,setupEmail);
    const statusResponse=s.waitForResponse(r=>r.url()===origin+'/api/v1/me/mfa');
    await securitySettings(s);
    assert.deepEqual(await (await statusResponse).json(),{enabled:false,passwordConfigured:true,recoveryCodesRemaining:0,enrollmentAvailable:true});
    await button(s,'Enable 2FA').click();
    await heading(s,'Set up authenticator').waitFor();
    const startSetup=async(value,expected)=>{
      await s.getByLabel('Current password',{exact:true}).fill(value);
      const response=s.waitForResponse(r=>r.url()===origin+'/api/v1/me/mfa/enroll/start');
      await button(s,'Continue to setup').click();
      const result=await response;
      assert.equal(result.status(),expected);
      return result.json();
    };
    await startSetup('wrong',401);
    await s.getByRole('alert').waitFor();
    const canceled=await startSetup(password,200);
    await s.getByLabel('Setup key',{exact:true}).waitFor();
    const cancelResponse=s.waitForResponse(r=>r.url()===origin+'/api/v1/me/mfa/enroll/cancel');
    await button(s,'Cancel setup').click();
    assert.equal((await cancelResponse).status(),200);
    await heading(s,'Two-factor authentication settings').waitFor();
    await button(s,'Enable 2FA').click();
    const pending=await startSetup(password,200);
    assert.notEqual(pending.generation,canceled.generation);
    const uri=new URL(pending.provisioningURI);
    const secret=uri.searchParams.get('secret');
    assert.equal(await s.getByLabel('Setup key',{exact:true}).inputValue(),secret);
    assert.ok(await s.evaluate(secrets=>![localStorage,sessionStorage].some(store=>Object.keys(store).some(k=>secrets.some(v=>(store.getItem(k)||'').includes(v)))),[secret,pending.generation,pending.provisioningURI,password]));
    assert.equal(new URL(s.url()).hash,'');
    // Independent Node HMAC implementation, not a backend code oracle.
    const bits=[...secret].map(ch=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(ch).toString(2).padStart(5,'0')).join('');
    const seed=Buffer.from(bits.match(/.{8}/g).map(v=>parseInt(v,2)));
    const otp=step=>{
      const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
      const sum=createHmac('sha1',seed).update(counter).digest();
      return String((sum.readUInt32BE(sum[sum.length-1]&15)&0x7fffffff)%1000000).padStart(6,'0');
    };
    const step=Math.floor(Date.now()/30000);
    const disallowed=new Set([-2,-1,0,1,2].map(delta=>otp(step+delta)));
    let wrong=0;while(disallowed.has(String(wrong).padStart(6,'0')))wrong++;
    const confirmSetup=async(value,expected)=>{
      await s.getByLabel('Authenticator code',{exact:true}).fill(value);
      const response=s.waitForResponse(r=>r.url()===origin+'/api/v1/me/mfa/enroll/confirm');
      await button(s,'Enable two-factor authentication').click();
      const result=await response;assert.equal(result.status(),expected);return result.json();
    };
    await confirmSetup(String(wrong).padStart(6,'0'),401);
    await s.getByRole('alert').waitFor();
    const result=await confirmSetup(otp(Math.floor(Date.now()/30000)),200);
    assert.equal(result.status,'mfa_enabled');
    assert.equal(result.recoveryCodes.length,10);
    await heading(s,'Save your recovery codes').waitFor();
    assert.deepEqual(await s.getByRole('list',{name:'Recovery codes'}).locator('li').allTextContents(),result.recoveryCodes);
    assert.equal(await s.getByLabel('Setup key',{exact:true}).count(),0);
    assert.ok(await s.evaluate(secrets=>![localStorage,sessionStorage].some(store=>Object.keys(store).some(k=>secrets.some(v=>(store.getItem(k)||'').includes(v)))),[secret,...result.recoveryCodes]));
    assert.equal(await button(s,'Done').isEnabled(),false);
    const downloadEvent=s.waitForEvent('download');
    await button(s,'Download recovery codes').click();
    const download=await downloadEvent;
    assert.equal(download.suggestedFilename(),'bdspro-recovery-codes.txt');
    const contents=await readFile(await download.path(),'utf8');
    assert.ok(result.recoveryCodes.every(value=>contents.split('\n').includes(value)));
    await download.delete();
    await s.getByLabel('I have saved my recovery codes').check();
    await button(s,'Done').click();
    await heading(s,'Two-factor authentication settings').waitFor();
    await s.getByText('Two-factor authentication is enabled',{exact:true}).waitFor();
    assert.equal(await s.locator('dt').filter({hasText:/^Unused recovery codes$/}).locator('xpath=following-sibling::dd[1]').textContent(),'10');
    assert.equal(await s.getByRole('list',{name:'Recovery codes'}).count(),0);
    await s.reload();
    await heading(s,'Two-factor authentication settings').waitFor();
    await s.getByText('Two-factor authentication is enabled',{exact:true}).waitFor();
    assert.equal(await s.getByRole('list',{name:'Recovery codes'}).count(),0);
    pass(stage);

    stage='recovery regeneration and one-time replacement UI';
    await button(s,'Regenerate recovery codes').click();
    await heading(s,'Regenerate recovery codes').waitFor();
    await button(s,'Use a recovery code').click();
    const action=async(path,buttonName,pw,value,expected)=>{
      await s.getByLabel('Current password',{exact:true}).fill(pw);
      await s.getByLabel('Recovery code',{exact:true}).fill(value);
      await s.getByLabel('I understand the consequences').check();
      const response=s.waitForResponse(r=>r.url()===origin+path);
      await button(s,buttonName).click();
      const r=await response;
      assert.equal(r.status(),expected);
      return r.json();
    };
    const replacePath='/api/v1/me/mfa/recovery/regenerate';
    await action(replacePath,'Generate new recovery codes','wrong',result.recoveryCodes[0],401);
    await s.getByRole('alert').waitFor();
    const replaced=await action(replacePath,'Generate new recovery codes',password,result.recoveryCodes[0],200);
    assert.equal(replaced.status,'recovery_codes_regenerated');
    await heading(s,'Save your recovery codes').waitFor();
    assert.equal(replaced.recoveryCodes.length,10);
    assert.ok(replaced.recoveryCodes.every(value=>!result.recoveryCodes.includes(value)));
    assert.deepEqual(await s.getByRole('list',{name:'Recovery codes'}).locator('li').allTextContents(),replaced.recoveryCodes);
    assert.ok(await s.evaluate(secrets=>![localStorage,sessionStorage].some(store=>Object.keys(store).some(k=>secrets.some(v=>(store.getItem(k)||'').includes(v)))),[...result.recoveryCodes,...replaced.recoveryCodes,password]));
    await s.getByLabel('I have saved my recovery codes').check();
    await button(s,'Done').click();
    await s.getByText('Two-factor authentication is enabled',{exact:true}).waitFor();
    assert.equal((await status(s,setupSession)).code,200);
    pass(stage);

    stage='disable MFA with existing factor and sign in again';
    await button(s,'Disable two-factor authentication').click();
    await heading(s,'Disable two-factor authentication').waitFor();
    await button(s,'Use a recovery code').click();
    const disablePath='/api/v1/me/mfa/disable';
    await action(disablePath,'Disable and sign out',password,result.recoveryCodes[1],401);
    await s.getByRole('alert').waitFor();
    const retired=await action(disablePath,'Disable and sign out',password,replaced.recoveryCodes[0],200);
    assert.deepEqual(retired,{status:'mfa_disabled',signInRequired:true});
    await heading(s,'Sign in to BDSPro').waitFor();
    assert.equal((await status(s,setupSession)).code,401);
    assert.ok(!(await setupContext.cookies(origin)).some(c=>c.name===prefix+setupSession));
    await s.locator('input[name=email]').fill(setupEmail);
    await s.locator('input[type=password]').fill(password);
    const nextLogin=s.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login');
    await button(s,'Sign In').click();
    const signedIn=await nextLogin;
    assert.equal(signedIn.status(),200);
    const signedInData=await signedIn.json();
    assert.equal(signedInData.user.id,initialData.user.id);
    assert.notEqual(signedInData.session.id,setupSession);
    await account(s,setupEmail);
    await securitySettings(s);
    await s.getByText('Two-factor authentication is not enabled',{exact:true}).waitFor();
    await button(s,'Enable 2FA').waitFor();
    pass(stage);
  } finally {await setupContext.close();}

  stage='email signup, actual mailbox link and explicit sign-in';
  const signupContext=await browser.newContext({ignoreHTTPSErrors:true,locale:'en-US'});
  try {
    await signupContext.route('**/*',route=>route.request().url().startsWith(origin+'/')||route.request().url().startsWith(otherOrigin+'/')?route.continue():route.abort());
    const page=await signupContext.newPage();
    const signupEmail='browser-signup@example.invalid';
    const username='browser_signup';
    const originalName='Nguyễn Minh An';
    const editedName='Nguyễn Minh An - BĐS';
    async function verifyIdentity(sessionID,expectedName){
      const identity=await page.evaluate(async id=>{
        const r=await fetch('/api/v1/me',{headers:{'X-BDSPro-Session':id},cache:'no-store'});
        if(!r.ok)return null;
        const u=await r.json();
        return {id:u.id,displayName:u.displayName,username:u.username};
      },sessionID);
      assert.deepEqual(identity,{id:first.user.id,displayName:expectedName,username});
    }
    await page.goto(origin);
    await heading(page,'Sign in to BDSPro').waitFor();
    await button(page,'Create free account').click();
    await heading(page,'Create BDSPro account').waitFor();
    const fillSignup=async(address,handle)=>{
      await page.locator('input[name=email]').fill(address);
      await page.locator('input[name=username]').fill(handle);
      await page.locator('input[name=password]').fill(password);
    };
    stage='registration validation and narrow-screen layout';
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'horizontal overflow at mobile width');
    await fillSignup(signupEmail,username);
    let registerRequests=0;
    const countRegister=request=>{if(request.url()===origin+'/api/v1/auth/register'&&request.method()==='POST')registerRequests++};
    page.on('request',countRegister);
    await page.locator('input[name=password]').fill('short');
    await button(page,'Create Free Account').click();
    await page.getByText('Use at least 15 characters.',{exact:true}).waitFor();
    assert.equal(registerRequests,0,'invalid form reached API');
    assert.equal(await page.locator('input[name=password]').getAttribute('aria-invalid'),'true');
    assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('name')),'password','invalid submit must focus the first invalid editable field');
    await page.locator('input[name=password]').fill(password);
    await page.setViewportSize({width:1280,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'horizontal overflow at desktop width');
    page.off('request',countRegister);
    pass(stage);
    stage='email signup, actual mailbox link and explicit sign-in';
    const created=page.waitForResponse(r=>r.url()===origin+'/api/v1/auth/register'&&r.request().method()==='POST');
    await button(page,'Create Free Account').click();
    const accepted=await created;
    assert.equal(accepted.status(),202);
    assert.equal(Object.hasOwn(accepted.request().postDataJSON(),'displayName'),false);
    assert.equal(accepted.request().postDataJSON().username,username);
    await heading(page,'Verify your account').waitFor();
    assert.ok(!(await signupContext.cookies(origin)).some(c=>c.name.startsWith(prefix)));
    // Direct sign-in before mailbox verification must not issue a session.
    const before=await page.evaluate(async({identifier,password})=>{
      const r=await fetch('/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-BDSPro-Transport':'cookie'},body:JSON.stringify({identifier,password})});
      return r.status;
    },{identifier:signupEmail,password});
    assert.equal(before,401);
    const mailbox=await signupContext.newPage();
    await mailbox.goto(otherOrigin+'/__gate/mailbox?kind=registration&recipient='+encodeURIComponent(signupEmail));
    await mailbox.getByRole('link',{name:'Verify Email',exact:true}).click();
    await heading(mailbox,'Account successfully verified!').waitFor();
    assert.equal(new URL(mailbox.url()).hash,'');
    assert.ok(!(await signupContext.cookies(origin)).some(c=>c.name.startsWith(prefix)));
    await button(page,"I've Verified My Account").click();
    await heading(page,'Account successfully verified!').waitFor();
    await button(page,'Continue to Sign In').click();
    const signIn=async(identifier)=>{
      await heading(page,'Sign in to BDSPro').waitFor();
      await page.locator('input[name=email]').fill(identifier);
      await page.locator('input[type=password]').fill(password);
      const response=page.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login'&&r.request().method()==='POST');
      await button(page,'Sign In').click();
      const r=await response;assert.equal(r.status(),200);return r.json();
    };
    const first=await signIn(signupEmail);
    assert.equal(first.user.displayName,'');
    assert.equal(first.user.username,username);
    await page.getByLabel('What is your name?').waitFor();
    await page.getByLabel('What is your name?').fill(originalName);
    assert.equal(await page.locator('input[name=profile-username]').inputValue(),username);
    assert.equal(await page.locator('input[name=profile-username]').getAttribute('readonly'),'');
    await page.getByRole('radio',{name:'Real estate broker'}).check();
    await button(page,'Continue').click();
    await account(page,signupEmail);
    pass(stage);

    stage='display name edit preserves identity and refreshes Continue metadata';
    await page.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('button',{name:'Profile',exact:true}).click();
    await heading(page,'Profile').waitFor();
    await page.locator('input[name=display-name]').fill(editedName);
    const saved=page.waitForResponse(r=>r.url()===origin+'/api/v1/me/profile'&&r.request().method()==='PUT');
    await button(page,'Update Profile').click();
    assert.equal((await saved).status(),200);
    await page.getByText('Profile saved.',{exact:false}).waitFor();
    await page.getByRole('navigation',{name:'Account settings',exact:true}).getByRole('button',{name:'Account',exact:true}).click();
    await account(page,signupEmail);
    await verifyIdentity(first.session.id,editedName);
    await menuAction(page,'Switch account');
    await heading(page,'Continue using BDSPro').waitFor();
    const active=candidate(page,signupEmail);
    await active.getByRole('button',{name:/Active session/}).waitFor();
    assert.ok((await active.innerText()).includes(editedName));
    await select(page,signupEmail);
    await verifyIdentity(first.session.id,editedName);
    await page.reload();
    await account(page,signupEmail);
    await verifyIdentity(first.session.id,editedName);
    await menuAction(page,'Sign out');
    await heading(page,'Sign in to BDSPro').waitFor();
    assert.equal((await status(page,first.session.id)).code,401);
    assert.equal(await button(page,'Back to your accounts').count(),0);
    assert.equal(await candidate(page,signupEmail).count(),0);
    await page.goto(origin+'/continue?authFlowId=untrusted');
    await heading(page,'Sign in to BDSPro').waitFor();
    await page.waitForURL(origin+'/sign-in');
    assert.equal(await button(page,'Back to your accounts').count(),0);
    assert.equal(await heading(page,'Continue using BDSPro').count(),0);
    const second=await signIn(username.toUpperCase());
    assert.equal(second.user.id,first.user.id);
    assert.equal(second.user.displayName,editedName);
    await account(page,signupEmail);
    pass(stage);

    stage='duplicate verified email and username rejected without new identity';
    await menuAction(page,'Add account');
    await button(page,'Create free account').click();
    await heading(page,'Create BDSPro account').waitFor();
    await fillSignup(signupEmail,'unused_signup_name');
    const duplicate=page.waitForResponse(r=>r.url()===origin+'/api/v1/auth/register'&&r.request().method()==='POST');
    await button(page,'Create Free Account').click();
    const conflict=await duplicate;
    assert.equal(conflict.status(),409);
    assert.equal((await conflict.json()).status,'email_already_exists');
    await page.getByText('There’s already an account with this email address.',{exact:false}).waitFor();
    await fillSignup('browser-unused@example.invalid',username);
    const duplicateName=page.waitForResponse(r=>r.url()===origin+'/api/v1/auth/register'&&r.request().method()==='POST');
    await button(page,'Create Free Account').click();
    const nameConflict=await duplicateName;
    assert.equal(nameConflict.status(),409);
    assert.equal((await nameConflict.json()).status,'username_already_exists');
    await page.getByRole('alert').waitFor();
    pass(stage);
  } finally { await signupContext.close(); }
} catch {
  // Avoid printing Playwright call logs, response bodies, cookie values or passwords.
  console.error('FAIL: browser '+stage);
  process.exitCode=1;
} finally {
  await browser?.close();
}
