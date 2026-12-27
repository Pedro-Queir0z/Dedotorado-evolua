/**
 * Baixa o APK de um build do EAS na CI (usado pelo GitHub Actions).
 * Uso: EXPO_TOKEN=... node scripts/ci-download-apk.mjs <buildId> [caminho-saida]
 */

import fs from 'node:fs';
import path from 'node:path';

const [buildId, outFile = 'release/Evolua-android.apk'] = process.argv.slice(2);
const token = process.env.EXPO_TOKEN;

if (!buildId || !token) {
  console.error('Informe o buildId e a variável EXPO_TOKEN.');
  process.exit(1);
}

const query = 'query($id: ID!) { builds { byId(buildId: $id) { id status appVersion artifacts { applicationArchiveUrl } } } }';

async function fetchBuild() {
  const res = await fetch('https://api.expo.dev/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query, variables: { id: buildId } }),
  });
  const data = await res.json();
  if (data.errors?.length) throw new Error(data.errors.map((e) => e.message).join('; '));
  return data.data?.builds?.byId;
}

let build = null;
for (let attempt = 0; attempt < 60; attempt++) {
  build = await fetchBuild();
  if (build?.status === 'FINISHED') break;
  if (build?.status === 'ERRORED' || build?.status === 'CANCELED') {
    throw new Error(`Build EAS terminou com status ${build.status}`);
  }
  console.log(`Aguardando build ${buildId} (${build?.status || 'NEW'})...`);
  await new Promise((resolve) => setTimeout(resolve, 20000));
}

const url = build?.artifacts?.applicationArchiveUrl;
if (!url) throw new Error('Artefato do APK não disponível.');

const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, bytes);
console.log(`APK v${build.appVersion} baixado em ${outFile} (${(bytes.length / 1048576).toFixed(1)} MB)`);
