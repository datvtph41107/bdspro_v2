import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatCopy } from './core/i18n/format.js';
import { getCopy, getSnapshot, changeLanguage, subscribe, translate, routeHeadings, initializeLanguage } from './core/i18n/store.js';
import { message, errorMessage, renderMessage } from './core/i18n/message.js';
import { detectLocale } from './core/i18n/locale.js';
import { pages } from './routes/pages.js';

const read=name=>JSON.parse(readFileSync(new URL('../resources/lang/'+name+'.json',import.meta.url),'utf8'));
import { flattenResource,compileResource } from './core/i18n/resource.js';
const en=flattenResource(read('en')),vi=flattenResource(read('vi')),aliases=flattenResource(read('aliases'));
const params=s=>[...s.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)].map(m=>m[1]).sort();
test('language resources have identical keys and placeholders',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(vi).sort());
  for(const [key,value] of Object.entries(en)){
    assert.equal(typeof value,'string',key);assert.equal(typeof vi[key],'string',key);
    assert.deepEqual(params(value),params(vi[key]),key);
    assert.ok(!Object.hasOwn(aliases,key),key);
  }
  for(const [key,ref] of Object.entries(aliases))assert.ok(Object.hasOwn(en,ref),key);
});
test('every route has a title and subtitle in the language resources',()=>{
  for(const id of Object.keys(pages)){
    assert.ok(Object.hasOwn(en,'routes.'+id+'.title'),id);
    assert.ok(Object.hasOwn(en,'routes.'+id+'.subtitle'),id);
    assert.equal(pages[id].heading,routeHeadings[id]);
  }
});
test('named interpolation treats data as text and requires parameters',()=>{
  assert.equal(formatCopy('Leave {teamName}?',{teamName:'<example>'}),'Leave <example>?');
  assert.throws(()=>formatCopy('Leave {teamName}?',{}),/missing_copy_parameter/);
});
test('locale selection, cache, notification and last-request-wins',async()=>{
  assert.equal(detectLocale(['fr-FR','vi-VN']),'vi');
  assert.equal(detectLocale(['fr-FR']),'en');
  assert.equal(initializeLanguage(),initializeLanguage());
  await initializeLanguage();
  await changeLanguage('en',{persist:false});
  const english=getSnapshot();let events=0;
  assert.equal(english.resources.account.AccountSettings,getCopy('account.AccountSettings'));
  assert.ok(Object.isFrozen(english.resources.account.AccountSettings));
  const stop=subscribe(()=>events++);
  await changeLanguage('vi',{persist:false});
  const vietnamese=getSnapshot();
  assert.equal(vietnamese.locale,'vi');
  assert.equal(getCopy('account.AccountSettings').passwordTitle,'Mật khẩu');
  assert.equal(getCopy('common').password,'Mật khẩu');
  assert.equal(translate('teams.LeaveTeam.deleteTitle',{teamName:'Alpha'}),'Rời và xóa nhóm Alpha?');
  assert.equal(renderMessage(message('feedback.account-actions.profile_saved')),'Đã lưu hồ sơ.');
  assert.equal(renderMessage(errorMessage('invalid_session')),vi['errors.invalid_session']);
  await changeLanguage('en',{persist:false});assert.equal(getSnapshot(),english);
  await changeLanguage('vi',{persist:false});assert.equal(getSnapshot(),vietnamese);
  assert.equal(events,3);
  const first=changeLanguage('en',{persist:false});const last=changeLanguage('vi',{persist:false});
  assert.equal((await first).applied,false);assert.equal((await last).applied,true);
  assert.equal(getSnapshot(),vietnamese);stop();
  await assert.rejects(changeLanguage('unsupported',{persist:false}),/unsupported_locale/);
  await changeLanguage('en',{persist:false});
});

test('nested resources preserve fallback and canonical aliases',()=>{
  const result=compileResource(en,Object.create(null),aliases);
  assert.equal(result.resources.account.AccountSettings.passwordTitle,en['common.password']);
  assert.equal(result.groups['account.AccountSettings'],result.resources.account.AccountSettings);
  assert.throws(()=>flattenResource({'bad.key':'x'}),/invalid_resource_key/);
});
