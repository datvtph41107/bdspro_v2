// Local artifact inventory. Build into an isolated directory, never live dist.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { RouteAccess } from '../src/config/route.constants.js';
import { routePublic } from '../src/config/routes.config.js';
import { build } from 'vite';
import { pages } from '../src/routes/pages.js';
import { routeModuleForPage, deferredModuleForPage } from '../src/routes/load.js';
import { hasSignupIntro } from '../src/layouts/AuthLayout/presentation.js';
import { providerForPage } from '../src/app/authentication/providers.js';
import { publicEntries } from '../src/routes/public-entry.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const { values, positionals: selected } = parseArgs({
  options: {
    locale: { type: 'string', multiple: true },
    viewport: { type: 'string', multiple: true },
    from: { type: 'string', multiple: true },
    startup: { type: 'string', multiple: true },
  },
  allowPositionals: true,
  strict: true,
});
for (const [name, options] of Object.entries(values)) {
  if (options.length > 1) throw new Error('Use at most one --' + name);
}
const locale = values.locale?.[0] ?? 'en';
const viewport = values.viewport?.[0] ?? 'desktop';
const from = values.from?.[0] ?? null;
const startup = values.startup?.[0] ?? 'target';
if (!['en', 'vi'].includes(locale)) throw new Error('Locale must be en or vi');
if (!['desktop', 'mobile'].includes(viewport)) throw new Error('Viewport must be desktop or mobile');
if (!['target', 'restore'].includes(startup)) throw new Error('Startup must be target or restore');
const desktop = viewport === 'desktop';
const known = ['bootstrap', ...publicEntries.map(route => route.id), ...Object.keys(pages)];
if ([...selected, ...(from === null ? [] : [from])].some(page => !known.includes(page))) {
  throw new Error('Unknown route; choose ' + known.join(', '));
}
const dist=mkdtempSync(join(tmpdir(),'bdspro-build-report-'));
const sizes=new Map();

function collect(manifest, roots) {
  const visited=new Set(),files=new Set(['index.html']);
  function visit(key) {
    if(visited.has(key))return;
    const chunk=manifest[key];
    if(!chunk)throw new Error('Missing build manifest entry: '+key);
    visited.add(key);
    for(const file of [chunk.file,...(chunk.css??[]),...(chunk.assets??[])])files.add(file);
    for(const dependency of chunk.imports??[])visit(dependency);
  }
  roots.forEach(visit);
  return [...files].sort();
}
function size(file){
  if(!sizes.has(file)){
    const data=readFileSync(join(dist,file));
    sizes.set(file,{file,rawBytes:data.length,gzipEstimate:/\.(html|js|css|svg|json)$/i.test(file)?gzipSync(data).length:data.length});
  }
  return sizes.get(file);
}
function summarize(files){
  const rows=files.map(size);
  return {files:rows.length,jsBytes:rows.filter(row=>row.file.endsWith('.js')).reduce((n,row)=>n+row.rawBytes,0),
    cssBytes:rows.filter(row=>row.file.endsWith('.css')).reduce((n,row)=>n+row.rawBytes,0),
    rawBytes:rows.reduce((n,row)=>n+row.rawBytes,0),gzipEstimateBytes:rows.reduce((n,row)=>n+row.gzipEstimate,0)};
}

try {
  await build({root,configFile:join(root,'vite.config.js'),build:{outDir:dist,manifest:true,emptyOutDir:true}});
  const manifest=JSON.parse(readFileSync(join(dist,'.vite','manifest.json'),'utf8'));
  const localeRoots=locale==='vi'?Object.keys(manifest).filter(key=>key.endsWith('/lang/vi.json')):[];
  if(locale==='vi'&&localeRoots.length!==1)throw new Error('Cannot resolve Vietnamese overlay');
  const groups=[
    ['bootstrap',['index.html','src/app/bootstrap.js','src/routes/load.js']],
    ...publicEntries.map(route => [route.id, ['index.html', route.entry]]),
    ...Object.keys(pages).map(page=>[page,['index.html','src/app/bootstrap.js','src/routes/load.js','src/App.jsx',
      ...(startup === 'restore' && pages[page].access === RouteAccess.Session
        ? [routeModuleForPage(routePublic.loading.id).entry] : []),
      routeModuleForPage(page).entry,
      ...(deferredModuleForPage(page) ? [deferredModuleForPage(page).entry] : []),
      ...(hasSignupIntro(page) && desktop ? ['src/layouts/AuthLayout/ProductShowcase/index.js'] : []),
      ...(providerForPage(page) ? [providerForPage(page).entry] : [])]]),
  ];
  const closure = roots => collect(manifest, [...roots, ...localeRoots]);
  const baseline = from === null ? null : new Set(closure(groups.find(([route]) => route === from)[1]));
  const summary=[];
  for(const [route,roots] of groups){
    if(selected.length&&!selected.includes(route))continue;
    const files=closure(roots);
    const total=summarize(files);
    const added=baseline ? summarize(files.filter(file => !baseline.has(file))) : null;
    summary.push({route,...total,...(added ? {
      newFiles: added.files, newJSBytes: added.jsBytes, newCSSBytes: added.cssBytes,
      newGzipEstimateBytes: added.gzipEstimateBytes,
    } : {})});
    if(selected.length){
      console.log('\n'+route);
      console.table(files.map(file=>({...size(file),...(baseline?{alreadyInBaseline:baseline.has(file)}:{})})));
    }
  }
  console.log('\nRoute artifact closures (locale '+locale+', viewport '+viewport+', startup '+startup+', bytes, gzip estimates)');
  if (startup === 'restore') console.log('Session routes include the initial public loading group, assuming successful restoration to the target.');
  if (from !== null) console.log('Incremental columns assume all '+from+' closure files already loaded; no runtime/browser cache assertion.');
  console.table(summary);
  console.log('Includes modeled route group, deferred view, authentication provider and desktop signup showcase. Excludes HTTP headers, runtime data, other deferred interactions and actual browser request timing. Shared files counted once per route.');
} finally {
  rmSync(dist,{recursive:true,force:true});
}
