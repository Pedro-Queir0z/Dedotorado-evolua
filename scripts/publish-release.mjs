/**
 * Publica um APK como Release no GitHub Releases (usado pelo atualizador do app).
 *
 * Uso:
 *   $env:GITHUB_TOKEN='ghp_...'
 *   node scripts/publish-release.mjs v1.0.1 release/Evolua-android.apk "Notas da versão"
 *
 * O token precisa da permissão Contents: write no repositório configurado
 * em EXPO_PUBLIC_UPDATE_REPO (.env) — nunca é salvo no projeto.
 */

import fs from 'node:fs';
import path from 'node:path';

const repo = (process.env.EXPO_PUBLIC_UPDATE_REPO || 'Pedro-Queir0z/Dedotorado-evolua').trim();
const token = process.env.GITHUB_TOKEN;
const tag = process.argv[2];
const apkPath = process.argv[3] || 'release/Evolua-android.apk';
const notes = process.argv[4] || `Atualização do Evolua ${tag}`;

if (!token) {
  console.error('Defina GITHUB_TOKEN com permissão Contents: write antes de rodar.');
  process.exit(1);
}
if (!tag || !/^v?\d+\.\d+\.\d+$/.test(tag)) {
  console.error('Informe a tag no formato v1.0.1 (ou 1.0.1).');
  process.exit(1);
}
if (!fs.existsSync(apkPath)) {
  console.error(`APK não encontrado: ${apkPath}`);
  process.exit(1);
}

const cleanTag = tag.startsWith('v') ? tag : `v${tag}`;
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'User-Agent': 'Evolua-Release-Script',
  'X-GitHub-Api-Version': '2022-11-28',
};

async function request(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { ...headers, ...init.headers } });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`${res.status} ${res.url}: ${typeof data === 'string' ? data : data?.message}`);
  }
  return data;
}

let release;
try {
  release = await request(`https://api.github.com/repos/${repo}/releases`, {
    method: 'POST',
    body: JSON.stringify({
      tag_name: cleanTag,
      name: `Evolua ${cleanTag}`,
      body: notes,
      draft: false,
      prerelease: false,
    }),
  });
  console.log(`Release criada: ${cleanTag}`);
} catch (error) {
  if (!String(error.message).includes('422')) throw error;
  release = await request(`https://api.github.com/repos/${repo}/releases/tags/${cleanTag}`);
  console.log(`Release ${cleanTag} já existia; atualizando o APK.`);
  for (const asset of release.assets || []) {
    if (asset.name === 'Evolua.apk') {
      await request(asset.url, { method: 'DELETE' });
    }
  }
}

const bytes = fs.readFileSync(apkPath);
const asset = await request(
  `https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=Evolua.apk`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/vnd.android.package-archive' },
    body: bytes,
  },
);

console.log(`APK publicado: ${asset.browser_download_url} (${(bytes.length / (1024 * 1024)).toFixed(1)} MB)`);
console.log(`Release: ${release.html_url}`);
console.log(`Repositório: ${repo}`);
