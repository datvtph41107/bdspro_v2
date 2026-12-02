import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./',import.meta.url));
function sourceFiles(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=join(dir,entry.name);
    if(entry.isDirectory()) return entry.name==='vendor'?[]:sourceFiles(path);
    return /\.(jsx?|mjs)$/.test(entry.name)&&!entry.name.endsWith('.test.js')?[path]:[];
  });
}
const files=sourceFiles(root);
const entries=files.map(file=>({file,path:relative(root,file).split(sep).join('/'),source:readFileSync(file,'utf8')}));
const imports=source=>[...source.matchAll(/(?:\bfrom\s+|\bimport\s*)['"](\.[^'"]+)['"]/g)].map(match=>match[1]);

test('every relative source import resolves',()=>{
  for(const {file,path,source} of entries) for(const spec of imports(source)) assert.ok(existsSync(resolve(dirname(file),spec)),path+' -> '+spec);
});
test('native controls, fetch and browser storage have explicit owners',()=>{
  for(const {path,source} of entries){
    if(!path.startsWith('components/ui/')) assert.doesNotMatch(source,/<(?:button|input|select)\b/,path);
    if(path!=='core/http/request.js') assert.doesNotMatch(source,/\bfetch\s*\(/,path);
    if(!path.startsWith('core/session/')&&!path.startsWith('core/security/')) assert.doesNotMatch(source,/\b(?:localStorage|sessionStorage)\b/,path);
    assert.doesNotMatch(source,/document\s*\.\s*cookie\b/,path);
  }
});
test('shared UI, core and API service dependencies point inward',()=>{
  for(const {file,path,source} of entries){
    for(const spec of imports(source)){
      const target=relative(root,resolve(dirname(file),spec)).split(sep).join('/');
      if(path.startsWith('components/ui/')) assert.ok(target.startsWith('components/ui/'),path+' -> '+target);
      if(path.startsWith('core/')) assert.ok(target.startsWith('core/')||target.startsWith('config/'),path+' -> '+target);
      if(path.startsWith('services/')) assert.ok(target.startsWith('core/'),path+' -> '+target);
    }
  }
});
