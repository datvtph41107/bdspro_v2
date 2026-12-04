// Local artifact inventory. Build into an isolated directory, never live dist.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { build } from 'vite';
import { pages, routeCollection } from '../src/routes/pages.js';
import { routeGroups, deferredViews } from '../src/routes/route-groups.js';
import { hasSignupIntro } from '../src/layouts/AuthLayout/presentation.js';
import { providerForPage } from '../src/app/authentication/providers.js';
import { publicEntries } from '../src/routes/public-entry.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
const locale=args.includes('--locale=vi')?'vi':'en';
const desktop = !args.includes('--viewport=mobile');
if (args.some(arg => arg.startsWith('--viewport=') && !['--viewport=desktop','--viewport=mobile'].includes(arg))) throw new Error('Viewport must be desktop or mobile');
const fromArgs = args.filter(arg => arg.startsWith('--from='));
if (fromArgs.length > 1) throw new Error('Use at most one --from=ROUTE');
const from = fromArgs.length ? fromArgs[0].slice('--from='.length) : null;
const selected = args.filter(arg => !arg.startsWith('--locale=') && !arg.startsWith('--from=') && !arg.startsWith('--viewport='));
const known = ['bootstrap', ...publicEntries.map(route => route.id), ...Object.keys(pages)];
if ([...selected, ...(from === null ? [] : [from])].some(page => !known.includes(page))) {
  throw new Error('Unknown route; choose ' + known.join(', '));
}
if (args.some(arg => arg.startsWith('--locale=') && !['--locale=en','--locale=vi'].includes(arg))) {
  throw new Error('Locale must be en or vi');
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
    ...Object.keys(pages).map(page=>[page,['index.html','src/app/bootstrap.js','src/App.jsx',
      routeGroups[routeCollection(pages[page])].entry,
      ...(pages[page].deferredView ? [deferredViews[pages[page].deferredView].entry] : []),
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
  console.log('\nRoute artifact closures (locale '+locale+', viewport '+(desktop?'desktop':'mobile')+', bytes, gzip estimates)');
  if (from !== null) console.log('Incremental columns assume all '+from+' closure files already loaded; no runtime/browser cache assertion.');
  console.table(summary);
  console.log('Includes modeled route group, declared deferred view, authentication provider and desktop signup showcase. Excludes HTTP headers, runtime data, other deferred interactions and actual browser request timing. Shared files counted once per route.');
} finally {
  rmSync(dist,{recursive:true,force:true});
}
