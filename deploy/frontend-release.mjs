// Invoked only under publish-frontend.sh's exclusive flock.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const [root, mode, second, third, fourth] = process.argv.slice(2);
const marker = path.join(root, '.bdspro-release-v2');
const originals = path.join(root, 'originals');
const releases = path.join(root, 'releases');
const current = path.join(root, 'current');
const checker = fileURLToPath(new URL('../frontend/scripts/check-dist.mjs', import.meta.url));
const validID = id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id);
const fail = message => { throw new Error(message); };
function number(name, fallback, minimum) {
  const raw = process.env[name] ?? String(fallback);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) < minimum) fail('Invalid '+name);
  return Number(raw);
}
const keep = number('BDS_FRONTEND_KEEP_RELEASES', 5, 2);
const days = number('BDS_FRONTEND_RETAIN_DAYS', 7, 1);
function entry(p) { try { return fs.lstatSync(p); } catch (e) { if (e.code !== 'ENOENT') throw e; return null; } }
function directory(p) { if (!entry(p)?.isDirectory()) fail('Expected real directory: '+p); }
function check(p) {
  const r = spawnSync(process.execPath, [checker, p], {stdio:'inherit'});
  if (r.status !== 0) fail('Artifact validation failed: '+p);
}
if (!entry(marker)) {
  // Do not adopt a legacy or unrelated directory, even if it has a current link.
  if (fs.readdirSync(root).some(n => n !== '.publish.lock')) fail('Use a new empty release root; legacy roots require explicit migration');
  if (mode === '--prune' || mode === '--rollback') fail('No release store initialized');
  fs.mkdirSync(originals);
  fs.mkdirSync(releases);
  fs.writeFileSync(marker, 'bdspro frontend release v2\n', {flag:'wx'});
}
if (!entry(marker)?.isFile() || fs.readFileSync(marker,'utf8') !== 'bdspro frontend release v2\n') fail('Invalid release store marker');
directory(originals); directory(releases);

function activeID() {
  const stat = entry(current);
  if (!stat) return null;
  if (!stat.isSymbolicLink()) fail('current must be a release symlink');
  const target = fs.readlinkSync(current);
  const id = target.startsWith('releases/') ? target.slice(9) : '';
  if (!validID(id)) fail('Invalid current link');
  directory(path.join(releases,id)); directory(path.join(originals,id));
  return id;
}
function inventory() {
  return fs.readdirSync(originals,{withFileTypes:true}).filter(e => {
    if (e.name.startsWith('.stage-')) return false;
    if (!validID(e.name) || !e.isDirectory()) fail('Invalid original release entry');
    return true;
  }).map(e => ({id:e.name, time:fs.statSync(path.join(originals,e.name)).mtimeMs}))
    .sort((a,b) => b.time-a.time || b.id.localeCompare(a.id));
}
function retention(rows, active, reserve=0) {
  const cutoff=Date.now()-days*86400000;
  return new Set(rows.filter((r,i)=>r.id===active || i<keep-reserve || r.time>=cutoff).map(r=>r.id));
}
const active = activeID();
const rows = inventory();
if (mode === '--prune') {
  if (!active) fail('No active release; refusing prune');
  const retained = retention(rows, active);
  for (const {id} of rows) {
    if (retained.has(id)) continue;
    // Only remove named entries of this explicitly initialized release store.
    const served=path.join(releases,id), original=path.join(originals,id);
    if (entry(served)) { directory(served); fs.rmSync(served,{recursive:true}); }
    directory(original); fs.rmSync(original,{recursive:true});
    console.log('Pruned '+id);
  }
  console.log('Current release unchanged. Expired chunks disappear from served assets on the next publication.');
} else {
  const rollback = mode === '--rollback';
  const id = rollback ? fourth : third;
  const old = rollback ? third : null;
  if (!validID(id) || (rollback && !validID(old))) fail('Invalid release ID');
  const source = rollback ? path.join(originals,old) : fs.realpathSync(mode);
  if (!rollback && (source===root || source.startsWith(root+path.sep))) fail('Use an external dist or --rollback');
  directory(source); check(source);
  const original=path.join(originals,id), served=path.join(releases,id);
  if (entry(original)||entry(served)) fail('Release already exists');
  const originalStage=fs.mkdtempSync(path.join(originals,'.stage-'));
  const servedStage=fs.mkdtempSync(path.join(releases,'.stage-'));
  const linkStage=fs.mkdtempSync(path.join(root,'.link-'));
  let originalCreated=false, servedCreated=false, switched=false;
  function copyBuild(from,to) {
    fs.mkdirSync(path.join(to,'assets'));
    fs.copyFileSync(path.join(from,'index.html'),path.join(to,'index.html'),fs.constants.COPYFILE_EXCL);
    mergeAssets(from,to);
  }
  function mergeAssets(from,to) {
    for (const name of fs.readdirSync(path.join(from,'assets'))) {
      const a=path.join(from,'assets',name), b=path.join(to,'assets',name);
      if (!entry(a)?.isFile()) fail('Unexpected asset: '+name);
      if (entry(b)) {
        if (!fs.readFileSync(a).equals(fs.readFileSync(b))) fail('Hashed asset collision: '+name);
      } else fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);
    }
  }
  function publicPermissions(dir) {
    fs.chmodSync(dir,0o755); fs.chmodSync(path.join(dir,'assets'),0o755);
    fs.chmodSync(path.join(dir,'index.html'),0o644);
    for (const name of fs.readdirSync(path.join(dir,'assets'))) fs.chmodSync(path.join(dir,'assets',name),0o644);
  }
  try {
    copyBuild(source,originalStage); check(originalStage);
    copyBuild(originalStage,servedStage);
    const retained=retention(rows,active,1);
    for (const oldID of retained) {
      const oldBuild=path.join(originals,oldID);
      directory(oldBuild); check(oldBuild); mergeAssets(oldBuild,servedStage);
    }
    check(servedStage); publicPermissions(originalStage); publicPermissions(servedStage);
    fs.renameSync(originalStage,original); originalCreated=true;
    fs.renameSync(servedStage,served); servedCreated=true;
    const link=path.join(linkStage,'current');
    fs.symlinkSync('releases/'+id,link);
    fs.renameSync(link,current); switched=true;
    console.log('Published '+id+'; retained '+retained.size+' earlier original builds');
  } finally {
    for (const stage of [originalStage,servedStage,linkStage]) fs.rmSync(stage,{recursive:true,force:true});
    if (!switched) {
      if (servedCreated) fs.rmSync(served,{recursive:true});
      if (originalCreated) fs.rmSync(original,{recursive:true});
    }
  }
}
