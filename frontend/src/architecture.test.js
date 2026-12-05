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
    return /\.(jsx?|tsx?|mjs)$/.test(entry.name)&&!entry.name.endsWith('.test.js')&&!entry.name.endsWith('.d.ts')?[path]:[];
  });
}
const files=sourceFiles(root);
const entries=files.map(file=>({file,path:relative(root,file).split(sep).join('/'),source:readFileSync(file,'utf8')}));
// JSDoc import() refers to IDE-only type contracts, not runtime modules.
const imports=source=>[...source.replace(/\/\*\*[\s\S]*?\*\//g,'').matchAll(/(?:\bfrom\s+|\bimport\s*(?:\(\s*)?)['"]((?:\.|~\/)[^'"]+)['"]/g)].map(match=>match[1]);

function resolveImport(file, spec) {
  const target = spec.startsWith('~/') ? resolve(root, spec.slice(2)) : resolve(dirname(file), spec);
  if (existsSync(target) && !/\.[a-z]+$/i.test(target)) {
    return ['index.ts', 'index.js'].map(name => join(target, name)).find(existsSync) ?? join(target, 'index.ts');
  }
  return target;
}

test('every local source import resolves',()=>{
  for(const {file,path,source} of entries) for(const spec of imports(source)) assert.ok(existsSync(resolveImport(file,spec)),path+' -> '+spec);
});
test('native controls, fetch and browser storage have explicit owners',()=>{
  for(const {path,source} of entries){
    const owners = {
      button: 'components/ui/Button/Button.tsx',
      input: 'components/ui/Input/Input.tsx',
      select: 'components/ui/Select/Select.tsx',
      textarea: 'components/ui/Input/Textarea.tsx',
      form: 'components/ui/Form/Form.tsx',
      a: 'components/ui/Anchor/Anchor.tsx',
    };
    for(const match of source.matchAll(/<(button|input|select|textarea|form|a)(?=[\s/>])/g))
      assert.equal(path,owners[match[1]],path+' -> '+match[1]);
    if(path!=='components/ui/Input/Input.tsx')
      assert.doesNotMatch(source,/<Input\b[^>]*\btype=["'](?:checkbox|radio)["']/,path);
    assert.doesNotMatch(source,/<Form\b[^>]*\bsubmit=/,path);
    assert.doesNotMatch(source,/<InputField\b[^>]*\bmultiline\b/,path);
    if(path!=='core/http/request.ts') assert.doesNotMatch(source,/\bfetch\s*\(/,path);
    if(!path.startsWith('core/session/')&&!path.startsWith('core/security/')&&path!=='core/i18n/locale.js'&&path!=='core/preferences/store.js') assert.doesNotMatch(source.replace(/(['"])(?:\.{1,2}\/|~\/)[^'"]*sessionStorage\.ts\1/g,''),/\b(?:localStorage|sessionStorage)\b/,path);
    assert.doesNotMatch(source,/document\s*\.\s*cookie\b/,path);
  }
});
test('shared UI, core and API service dependencies point inward',()=>{
  for(const {file,path,source} of entries){
    for(const spec of imports(source)){
      const target=relative(root,resolveImport(file,spec)).split(sep).join('/');
      if(path.startsWith('components/ui/')) assert.ok(target.startsWith('components/ui/')||target.startsWith('core/i18n/'),path+' -> '+target);
      if(path.startsWith('core/')) assert.ok(target.startsWith('core/')||target.startsWith('config/')||(path==='core/i18n/store.js'&&target.startsWith('../resources/lang/')),path+' -> '+target);
      if(path.startsWith('services/')) assert.ok(target.startsWith('core/')||target.startsWith('services/contracts/')||target.startsWith('schemas/'),path+' -> '+target);
    }
  }
});

test('React module files match their owner and expose an index',()=>{
  for(const {file,path} of entries){
    if(!/^(views|layouts|components\/(?:team|preferences|security))\//.test(path)||!/\.[jt]sx$/.test(path))continue;
    const moduleName = path.split('/').at(-2);
    assert.ok(['.tsx', '.jsx'].some(extension => existsSync(join(dirname(file), moduleName + extension))),path);
    assert.ok(['index.ts', 'index.js'].some(name => existsSync(join(dirname(file), name))),path);
  }
});
test('external React feature imports use the module public entry',()=>{
  for(const {file,path,source} of entries)for(const spec of imports(source)){
    const target=relative(root,resolveImport(file,spec)).split(sep).join('/');
    if(/^(views|layouts|components\/(?:team|preferences|security))\//.test(target)&&/\.[jt]sx$/.test(target))
      assert.equal(dirname(resolveImport(file,spec)),dirname(file),path+' -> '+target);
  }
});

test('language resources have a single loading owner',()=>{
  for(const {path,source} of entries){
    if(path!=='core/i18n/store.js')assert.doesNotMatch(source,/resources\/lang\//,path);
    assert.doesNotMatch(source,/from ['"][^'"]*\/content\//,path);
  }
});

test('styles are owned by a feature or the global foundation',()=>{
  assert.equal(existsSync(join(root,'styles/patterns.css')),false);
  assert.equal(existsSync(join(root,'views/teams/Teams.module.css')),false);
  for(const {file,path,source} of entries){
    if(!/\.[jt]sx$/.test(path))continue;
    for(const spec of imports(source).filter(value=>value.endsWith('.module.css'))){
      // Shared UI controls may share one implementation; feature styles are local.
      if(/^(views|layouts)\//.test(path))assert.equal(dirname(resolveImport(file,spec)),dirname(file),path+' -> '+spec);
    }
  }
});

test('transport internals and application bootstrap have a single caller boundary',()=>{
  for(const {file,path,source} of entries){
    for(const spec of imports(source)){
      const target=relative(root,resolveImport(file,spec)).split(sep).join('/');
      if(target==='core/http/request.ts')assert.equal(path,'core/http/api.ts',path);
      if(target==='core/http/transport.ts')assert.ok(['core/http/api.ts','core/http/request.ts'].includes(path),path);
      if(target==='app/bootstrap.ts' && path!=='main.jsx') {
        // App consumes the inferred runtime type, never the bootstrap command.
        assert.equal(path,'App.tsx',path);
        assert.ok(!imports(source.replace(/^import type \{ AppRuntime \} from '\.\/app\/bootstrap\.ts';$/m,'')).includes(spec),path);
      }
      if(target==='styles/index.css')assert.equal(path,'main.jsx',path);
    }
  }
});

test('legacy i18n aliases do not return through production imports',()=>{
  assert.equal(existsSync(join(root,'config/messages.js')),false);
  for(const {path,source} of entries){
    assert.doesNotMatch(source,/\b(?:routeHeadings|pageTitles|useCopy|getCopy)\b/,path);
    assert.equal(source.includes('config/messages'),false,path);
  }
});

test('every production source module is reachable from the application entry',()=>{
  const graph=new Map(entries.map(entry=>[entry.file,entry]));
  const visited=new Set();
  function visit(file){
    if(visited.has(file)||!graph.has(file))return;
    visited.add(file);
    const {source}=graph.get(file);
    for(const spec of imports(source))visit(resolveImport(file,spec));
  }
  visit(join(root,'main.jsx'));
  assert.deepEqual(entries.filter(entry=>!visited.has(entry.file)).map(entry=>entry.path),[]);
});

test('optional signup presentation cannot depend on authentication or transport',()=>{
  const prefix='layouts/AuthLayout/ProductShowcase/';
  for(const {file,path,source} of entries.filter(entry=>entry.path.startsWith(prefix))){
    for(const spec of imports(source)){
      const target=relative(root,resolveImport(file,spec)).split(sep).join('/');
      assert.ok(target.startsWith(prefix)||target.startsWith('components/ui/')||target.startsWith('core/i18n/'),path+' -> '+target);
    }
  }
});
