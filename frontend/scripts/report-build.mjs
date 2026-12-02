// Local artifact inventory. Build into an isolated directory, never live dist.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { build } from 'vite';
import { pages, routeFeatureNames } from '../src/routes/pages.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
const locale=args.includes('--locale=vi')?'vi':'en';
const selected=args.filter(arg=>arg!=='--locale=vi'&&arg!=='--locale=en');
if(selected.some(page=>!Object.hasOwn(pages,page)&&!['bootstrap','public-profile'].includes(page))){
  throw new Error('Unknown route; choose '+['bootstrap','public-profile',...Object.keys(pages)].join(', '));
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
function featureEntry(manifest,name){
  const matches=Object.keys(manifest).filter(key=>key.endsWith('/'+name+'/index.js'));
  if(matches.length!==1)throw new Error('Cannot resolve feature manifest entry: '+name);
  return matches[0];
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
  await build({root,build:{outDir:dist,manifest:true,emptyOutDir:true}});
  const manifest=JSON.parse(readFileSync(join(dist,'.vite','manifest.json'),'utf8'));
  const localeRoots=locale==='vi'?Object.keys(manifest).filter(key=>key.endsWith('/lang/vi.json')):[];
  if(locale==='vi'&&localeRoots.length!==1)throw new Error('Cannot resolve Vietnamese overlay');
  const groups=[
    ['bootstrap',['index.html','src/app/bootstrap.js','src/routes/components.js']],
    ['public-profile',['index.html',featureEntry(manifest,'PublicProfile')]],
    ...Object.keys(pages).map(page=>[page,['index.html','src/app/bootstrap.js','src/App.jsx',
      ...routeFeatureNames(page).map(name=>featureEntry(manifest,name))]]),
  ];
  const summary=[];
  for(const [route,roots] of groups){
    if(selected.length&&!selected.includes(route))continue;
    const files=collect(manifest,route==='bootstrap'?roots:[...roots,...localeRoots]);
    summary.push({route,...summarize(files)});
    if(selected.length){console.log('\n'+route);console.table(files.map(size));}
  }
  console.log('\nRoute static artifact closures (locale '+locale+', bytes, gzip estimates)');
  console.table(summary);
  console.log('Excludes HTTP headers, runtime data, deferred interactions, actual browser request timing. Shared files counted once per route.');
} finally {
  rmSync(dist,{recursive:true,force:true});
}
