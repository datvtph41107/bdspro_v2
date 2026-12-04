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
// Validate the script and stylesheet/modulepreload references of Vite's
// generated HTML. This is an artifact invariant, not a general HTML parser
// or an assertion that browser-delivered code is secret.
let entryScripts=0;
for(const match of html.matchAll(/<(script|link)\b([^>]*)>/gi)){
  const tag=match[1].toLowerCase();
  const attributes=new Map();
  for(const [,name,double,single,bare] of match[2].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)){
    const key=name.toLowerCase();
    if(attributes.has(key))throw new Error('Duplicate bundled HTML attribute: '+key);
    attributes.set(key,double??single??bare);
  }
  const rel=(attributes.get('rel')??'').toLowerCase().split(/\s+/);
  if(tag==='link'&&!rel.some(value=>value==='stylesheet'||value==='modulepreload'))continue;
  const url=attributes.get(tag==='script'?'src':'href');
  if(tag==='script'&&url===undefined)throw new Error('Unexpected inline script in built entry');
  const expectedExtension=tag==='script'||rel.includes('modulepreload')?'.js':'.css';
  if(!url?.startsWith('/assets/')||!names.has(url.slice('/assets/'.length))||!url.endsWith(expectedExtension))
    throw new Error('Unexpected or missing bundled HTML reference: '+String(url));
  if(tag==='script'){
    if(attributes.get('type')?.toLowerCase()!=='module')throw new Error('Expected a module entry script');
    entryScripts++;
  }
}
if(entryScripts!==1)throw new Error('Expected exactly one bundled entry script');
console.table([{assets:assets.length,totalBytes:bytes,jsBytes:js,cssBytes:css,gzipJSAndCSS:gzip}]);
console.log('Artifact layout valid. This is not a secret scanner or browser benchmark.');
