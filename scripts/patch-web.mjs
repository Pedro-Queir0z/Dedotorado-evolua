/** Injeta metadados PWA no index.html e gera o sw.js com precache dos bundles reais. */

import fs from 'node:fs';
import path from 'node:path';

const indexHtml = path.resolve('dist', 'index.html');
const swSource = path.resolve('public', 'sw.js');
const swOutput = path.resolve('dist', 'sw.js');
const version = JSON.parse(fs.readFileSync(path.resolve('app.json'), 'utf8')).expo.version || '1.0.0';

if (!fs.existsSync(indexHtml)) {
  console.error('dist/index.html não encontrado. Rode "expo export --platform web" antes.');
  process.exit(1);
}

let html = fs.readFileSync(indexHtml, 'utf8');
html = html.replace('<html lang="en">', '<html lang="pt-BR">');

if (!html.includes('/manifest.json')) {
  const tags = [
    '  <link rel="manifest" href="/manifest.json" />',
    '  <meta name="theme-color" content="#090D0B" />',
    '  <meta name="apple-mobile-web-app-capable" content="yes" />',
    '  <meta name="apple-mobile-web-app-title" content="Evolua" />',
    '  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
    '  <link rel="apple-touch-icon" href="/icons/icon-192.png" />',
  ].join('\n');
  html = html.replace('</head>', `${tags}\n</head>`);
}
fs.writeFileSync(indexHtml, html);

// Descobre todos os assets locais referenciados no HTML (bundles JS do Expo) para
// que o service worker os guarde no cache já na primeira instalação.
const assets = new Set([
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]);
for (const match of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) {
  const asset = match[1].split('?')[0].split('#')[0];
  if (!asset.startsWith('/_expo/') && !asset.startsWith('/assets/')) continue;
  assets.add(asset);
}

function walk(dir, prefix) {
  if (!fs.existsSync(dir)) return [];
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const relative = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) result.push(...walk(path.join(dir, entry.name), relative));
    else result.push(relative);
  }
  return result;
}

// Inclui todos os bundles JS (inclusive os carregados sob demanda pelo Expo Router) e assets.
for (const file of walk(path.resolve('dist', '_expo'), '/_expo')) assets.add(file);
for (const file of walk(path.resolve('dist', 'assets'), '/assets')) assets.add(file);

let sw = fs.readFileSync(swSource, 'utf8');
sw = sw.replace(/const CACHE = '[^']+';/, `const CACHE = 'evolua-v${version}';`);
sw = sw.replace(/const PRECACHE = \[[\s\S]*?\];/, `const PRECACHE = ${JSON.stringify(Array.from(assets), null, 2)};`);
fs.writeFileSync(swOutput, sw);

console.log(`PWA: metadados injetados e sw.js gerado com ${assets.size} entradas de precache`);
