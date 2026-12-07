import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { flattenResource } from '../src/core/i18n/resource.js';
import { pages, routePath, routeCollection, routePublic, routePrivate } from '../src/config/routes.config.ts';
import { RouteCollection } from '../src/config/route.constants.ts';
import { pageCopyKey } from '../src/layouts/PageFrame/copy.js';
import { routeModuleForPage } from '../src/routes/routeModules.ts';

// Developer-only catalog lookup. Source candidates are lexical references,
// not an AST call graph or proof that a key is used at runtime.
const root = fileURLToPath(new URL('../', import.meta.url));
const query = process.argv.slice(2).join(' ').trim();
if (!query) {
  console.error('Usage: npm run ui:trace -- "visible text or catalog.key"');
  process.exit(1);
}

const read = path => readFileSync(join(root, path), 'utf8');
const catalogs = Object.fromEntries(['en', 'vi'].map(locale => [
  locale, flattenResource(JSON.parse(read('resources/lang/' + locale + '.json'))),
]));
const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/đ/g, 'd').trim();
const needle = normalize(query);
if (!needle) {
  console.error('Search text is empty after normalization.');
  process.exit(1);
}
const words = needle.split(/\s+/);
const keys = new Set([...Object.keys(catalogs.en), ...Object.keys(catalogs.vi)]);
function rank(key) {
  const values = [key, catalogs.en[key], catalogs.vi[key]].filter(value => typeof value === 'string').map(normalize);
  if (values.some(value => value === needle)) return 0;
  if (values.some(value => value.includes(needle))) return 1;
  if (values.some(value => words.every(word => value.includes(word)))) return 2;
  return 3;
}
const matches = [...keys].map(key => ({ key, rank: rank(key) }))
  .filter(item => item.rank < 3).sort((a, b) => a.rank - b.rank || a.key.localeCompare(b.key));
if (!matches.length) {
  console.log('No matching catalog key or text. Try fewer words or the exact key.');
  process.exitCode = 1;
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'vendor' ? [] : sourceFiles(path);
    return /\.(jsx?|tsx?|mjs)$/.test(entry.name) && !entry.name.endsWith('.test.js') && !entry.name.endsWith('.d.ts') ? [path] : [];
  });
}
const files = sourceFiles(join(root, 'src')).map(path => ({
  path: relative(root, path).split(sep).join('/'),
  lines: readFileSync(path, 'utf8').split(/\r?\n/),
}));
const escapePattern = value => value.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
function references(key) {
  const parts = key.split('.');
  const [namespace, section] = parts;
  const leaf = parts.at(-1);
  const literal = new RegExp("['\"]" + escapePattern(key) + "['\"]");
  const property = name => /^[A-Za-z_$][\w$]*$/.test(name)
    ? '\\.' + escapePattern(name)
    : '\\[\\s*["\\\']' + escapePattern(name) + '["\\\']\\s*\\]';
  const selection = property(namespace) + (parts.length > 2 ? property(section) : '');
  const sectionCall = new RegExp('useResources\\(\\s*\\$\\s*=>\\s*\\$' + selection + '(?![\\w$])');
  const member = new RegExp("\\." + escapePattern(leaf) + "\\b");
  const sectionRead = parts.length > 2 ? namespace + '.' + section : 'resources.' + namespace;
  return files.flatMap(file => {
    const exact = file.lines.findIndex(line => literal.test(line));
    if (exact >= 0) return [file.path + ':' + (exact + 1) + ' [literal key]'];
    const namespaceLine = file.lines.findIndex(line => sectionCall.test(line) || line.includes(sectionRead));
    if (namespaceLine < 0 || !file.lines.some(line => member.test(line))) return [];
    return [file.path + ':' + (namespaceLine + 1) + ' [namespace + member candidate]'];
  });
}

for (const { key } of matches.slice(0, 30)) {
  console.log('\n' + key);
  for (const locale of ['en', 'vi']) console.log('  resources/lang/' + locale + '.json: ' + (catalogs[locale][key] ?? '(missing)'));
  const [namespace, routeKey, field] = key.split('.');
  if (namespace === 'routes' && ['title', 'subtitle'].includes(field)) {
    const routes = Object.entries(pages).filter(([id]) => pageCopyKey(id) === routeKey);
    for (const [id, route] of routes) {
      if (id === routePublic.loading.id) {
        console.log('  Application state: session restoration (no route binding)');
        console.log('  Entry: src/app/SessionRestoration.tsx');
        console.log('  View: src/views/auth/Loading/Loading.jsx');
        continue;
      }
      const collection = routeCollection(route);
      const configName = collection === RouteCollection.Private ? 'routePrivate' : 'routePublic';
      const config = collection === RouteCollection.Private ? routePrivate : routePublic;
      const key = Object.keys(config).find(name => config[name].id === id);
      const definition = key ? configName + '.' + key : null;
      const file = files.find(entry => entry.path === routeModuleForPage(id).bindingsEntry);
      const line = definition ? file?.lines.findIndex(value => value.trimStart() === 'path: ' + definition + '.renderPath,') ?? -1 : -1;
      console.log('  Route: ' + (definition ?? id) + ' (' + id + ') -> ' + routePath(id));
      if (line >= 0) {
        console.log('  Binding: ' + file.path + ':' + (line + 1));
        console.log(file.lines.slice(line, line + 4).map(value => '    ' + value.trim()).join('\n'));
        const component = file.lines.slice(line, line + 3).join('\n').match(/\bcomponent:\s*(\w+),/)?.[1];
        const source = component && files.find(entry => entry.lines.some(value => value.includes('function ' + component + '(')));
        if (source) {
          const headingLine = source.lines.findIndex(value => value.includes('<PageHeading'));
          console.log('  View: ' + source.path + (headingLine >= 0 ? ':' + (headingLine + 1) : ''));
          for (const importLine of source.lines.filter(value => value.includes('.module.css'))) console.log('    ' + importLine.trim());
        } else {
          console.log('  View: inspect the component binding (may be deferred)');
        }
      }
    }
  }
  const candidates = references(key);
  for (const candidate of candidates.slice(0, 12)) console.log('  ' + candidate);
  if (candidates.length > 12) console.log('  … ' + (candidates.length - 12) + ' additional lexical candidates');
}
if (matches.length > 30) console.log('\n' + matches.length + ' matches; showing first 30. Narrow the query.');
