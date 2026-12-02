// Local production artifact inventory, not a browser benchmark or a test gate.
import { readFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const manifestPath=join(dist,'.vite','manifest.json');

function collect(manifest, roots) {
  const visited=new Set(),files=new Set(['index.html']);
  function visit(key) {
    if(visited.has(key))return;
    const chunk=manifest[key];
    if(!chunk)throw new Error('Missing build manifest entry: '+key);
    visited.add(key);
    for(const file of [chunk.file,...(chunk.css??[]),...(chunk.assets??[])])files.add(file);
    // Deliberately exclude dynamicImports: only the requested route roots
    // and their static imports belong to this initial-load estimate.
    for(const dependency of chunk.imports??[])visit(dependency);
  }
  roots.forEach(visit);
  return [...files].sort();
}
function summarize(files) {
  const rows=files.map(file=>{
    const data=readFileSync(join(dist,file));
    const compressible=/\.(?:html|js|css|svg|json)$/i.test(file);
    return {file,rawBytes:data.length,gzipEstimate:compressible?gzipSync(data).length:data.length};
  });
  console.table(rows);
  console.log({files:rows.length,rawBytes:rows.reduce((n,row)=>n+row.rawBytes,0),
    gzipEstimateBytes:rows.reduce((n,row)=>n+row.gzipEstimate,0)});
}

try {
  const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
  const groups=[
    ['Bootstrap',['index.html']],
    ['Sign-in / account chooser',['index.html','src/App.jsx']],
    ['Public profile',['index.html','src/views/account/PublicProfile/index.js']],
  ];
  for(const [label,roots] of groups){
    console.log('\n'+label+' — static artifact closure');
    summarize(collect(manifest,roots));
  }
  console.log('\nEstimates only: excludes HTTP headers, request timing, runtime data and later dynamic imports.');
} finally {
  // Do not leave source-to-artifact mapping in deployable output.
  rmSync(manifestPath,{force:true});
}
