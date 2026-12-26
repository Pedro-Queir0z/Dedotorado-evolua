import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  compareVersions,
  findApkAsset,
  isNewerVersion,
  normalizeVersion,
  parseLatestRelease,
} from '../src/domain/updater';

test('normalizeVersion aceita tag com prefixo v e remove sufixos', () => {
  assert.equal(normalizeVersion('v1.0.2'), '1.0.2');
  assert.equal(normalizeVersion('1.10.3-beta.1'), '1.10.3');
  assert.equal(normalizeVersion('  V2.0.0  '), '2.0.0');
  assert.equal(normalizeVersion('release'), '');
});

test('compareVersions compara numericamente (1.0.10 > 1.0.9)', () => {
  assert.equal(compareVersions('1.0.10', '1.0.9'), 1);
  assert.equal(compareVersions('1.2.0', '1.10.0'), -1);
  assert.equal(compareVersions('v2.0.0', '2.0.0'), 0);
  assert.equal(isNewerVersion('v1.0.1', '1.0.0'), true);
  assert.equal(isNewerVersion('1.0.0', '1.0.0'), false);
  assert.equal(isNewerVersion('0.9.9', '1.0.0'), false);
});

test('findApkAsset prefere Evolua.apk e ignora outros arquivos', () => {
  const assets = [
    { name: 'notas.txt', browser_download_url: 'https://example.com/notas.txt' },
    { name: 'Evolua-debug.apk', browser_download_url: 'https://example.com/debug.apk' },
    { name: 'Evolua.apk', browser_download_url: 'https://example.com/evolua.apk', size: 100 * 1024 * 1024 },
  ];
  assert.equal(findApkAsset(assets)?.name, 'Evolua.apk');
  assert.equal(findApkAsset([assets[0]]), null);
  assert.equal(findApkAsset(undefined), null);
});

test('parseLatestRelease ignora mesma versão, rascunhos e pré-releases', () => {
  const release = {
    tag_name: 'v1.0.1',
    body: 'Correção do splash',
    assets: [{ name: 'Evolua.apk', browser_download_url: 'https://example.com/Evolua.apk', size: 101350709 }],
  };
  const result = parseLatestRelease(release, '1.0.0');
  assert.equal(result?.version, '1.0.1');
  assert.equal(result?.tag, 'v1.0.1');
  assert.equal(result?.notes, 'Correção do splash');
  assert.equal(result?.sizeMb, 97);
  assert.equal(parseLatestRelease(release, '1.0.1'), null);
  assert.equal(parseLatestRelease({ ...release, draft: true }, '1.0.0'), null);
  assert.equal(parseLatestRelease({ ...release, prerelease: true }, '1.0.0'), null);
  assert.equal(parseLatestRelease({ tag_name: 'v1.0.1', assets: [] }, '1.0.0'), null);
});
