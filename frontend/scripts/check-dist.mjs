// Artifact contract; no network calls, no source checkout or secret file reads.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root=resolve(process.argv[2]??fileURLToPath(new URL('../dist',import.meta.url)));
const entries=readdirSync(root,{withFileTypes:true});
if(entries.length!==2||!entries.some(e=>e.name==='index.html'&&e.isFile())||
    !entries.some(e=>e.name==='assets'&&e.isDirectory()))throw new Error('dist must contain only index.html and assets/');
const assets=readdirSync(join(root,'assets'),{withFileTypes:true});
const hashed=/^[^.][^/]*-[A-Za-z0-9_-]{8,}\.(js|css|woff2?|svg|png|jpe?g|webp|avif|gif|ico)$/i;
let bytes=statSync(join(root,'index.html')).size;
let js=0,css=0,gzip=0;
const names=new Set(assets.map(e=>e.name));
for(const entry of assets){
  if(!entry.isFile()||!hashed.test(entry.name))throw new Error('Unexpected dist asset: '+entry.name);
  const data=readFileSync(join(root,'assets',entry.name));
  bytes+=data.length;
  if(/\.(js|css)$/i.test(entry.name)){
    if(/(?:\/\/[#@]\s*sourceMappingURL=|\/\*[#@]\s*sourceMappingURL=)/.test(data.toString('utf8')))throw new Error('Unexpected source map directive: '+entry.name);
    gzip+=gzipSync(data).length;
    if(entry.name.endsWith('.js'))js+=data.length;else css+=data.length;
  }
}
const html=readFileSync(join(root,'index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)){
  if(!names.has(match[1]))throw new Error('HTML references missing asset: '+match[1]);
}
if(!/<script[^>]+src="\/assets\//.test(html))throw new Error('Missing bundled entry script');
console.table([{assets:assets.length,totalBytes:bytes,jsBytes:js,cssBytes:css,gzipJSAndCSS:gzip}]);
console.log('Artifact layout valid. This is not a secret scanner or browser benchmark.');
