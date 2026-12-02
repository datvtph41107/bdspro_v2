import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCopy } from './content/format.js';
import { commonCopy } from './content/common.js';
import { accountSettingsCopy } from './content/account/AccountSettings.js';
import { routeCopy } from './content/routes.js';
import { pages } from './routes/pages.js';

test('common account labels have the same canonical values',()=>{
  assert.equal(accountSettingsCopy.emailLabel,commonCopy.email);
  assert.equal(accountSettingsCopy.passwordTitle,commonCopy.password);
  assert.equal(accountSettingsCopy.retryAction,commonCopy.retry);
});
test('named interpolation preserves data as text and requires parameters',()=>{
  assert.equal(formatCopy('Leave {teamName}?',{teamName:'<example>'}),'Leave <example>?');
  assert.throws(()=>formatCopy('Leave {teamName}?',{}),/missing_copy_parameter/);
});
test('every registered route uses the canonical content heading',()=>{
  for(const [id,page] of Object.entries(pages)){
    assert.equal(page.heading,routeCopy[id],id);
    assert.equal(page.heading.length,2,id);
  }
});
