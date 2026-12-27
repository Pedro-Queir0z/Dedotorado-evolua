/**
 * Atalho único para publicar o Evolua:
 *   1) exporta a versão web + PWA (dist/)
 *   2) sincroniza o código nos dois repositórios GitHub (web + APK)
 *   3) gera o APK no EAS, baixa e (se GITHUB_TOKEN estiver definido) publica o Release
 *
 * Uso:
 *   npm run publish:all
 *   $env:GITHUB_TOKEN='seu-token'; npm run publish:all
 *   npm run publish:all -- --no-apk   # só web + repos
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8')).expo.version;
const REPO_WEB = 'Pedro-Queir0z/Pedro-Queir0z.github.io';
const REPO_APK = 'Pedro-Queir0z/Dedotorado-evolua';
const WEB_REMOTE = `https://github.com/${REPO_WEB}.git`;
const APK_REMOTE = `https://github.com/${REPO_APK}.git`;
const DESKTOP_APK = path.join(os.homedir(), 'Desktop', 'Evolua.apk');
const LOCAL_APK = path.join(ROOT, 'release', 'Evolua-android.apk');
const NO_APK = process.argv.includes('--no-apk');
const NO_GIT = process.argv.includes('--no-git');
const nodeDir = path.dirname(process.execPath);
const npmCmd = process.platform === 'win32' ? path.join(nodeDir, 'npm.cmd') : 'npm';
const npxCmd = process.platform === 'win32' ? path.join(nodeDir, 'npx.cmd') : 'npx';

function findGit() {
  const check = (cmd) => spawnSync(cmd, ['--version'], { stdio: 'ignore' }).status === 0;
  if (check('git')) return 'git';
  const base = path.join(os.homedir(), 'AppData', 'Local', 'GitHubDesktop');
  if (fs.existsSync(base)) {
    for (const entry of fs.readdirSync(base)) {
      const candidate = path.join(base, entry, 'resources', 'app', 'git', 'cmd', 'git.exe');
      if (fs.existsSync(candidate) && check(candidate)) return candidate;
    }
  }
  throw new Error('Git não encontrado. Instale o Git ou o GitHub Desktop.');
}

function resolveCommand(cmd) {
  if (process.platform === 'win32' && cmd.toLowerCase().endsWith('.cmd')) {
    const name = path.basename(cmd, '.cmd').toLowerCase();
    return {
      executable: process.execPath,
      prefix: [path.join(path.dirname(cmd), 'node_modules', 'npm', 'bin', `${name}-cli.js`)],
    };
  }
  return { executable: cmd, prefix: [] };
}

function run(cmd, args, opts = {}) {
  const { executable, prefix } = resolveCommand(cmd);
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const result = spawnSync(executable, [...prefix, ...args], { stdio: 'inherit', cwd: ROOT, ...opts });
  if (result.status !== 0) throw new Error(`Comando falhou (${result.status}): ${cmd} ${args.join(' ')}`);
  return result.stdout?.toString().trim() || '';
}

function ensureGitHistory(git) {
  if (fs.existsSync(path.join(ROOT, '.git'))) return;
  // Primeira sincronização: clona o repo web para preservar o histórico existente.
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'evolua-git-'));
  try {
    run(git, ['clone', WEB_REMOTE, temp]);
    fs.cpSync(path.join(temp, '.git'), path.join(ROOT, '.git'), { recursive: true });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

function ensureRemote(git, name, url) {
  const exists = spawnSync(git, ['remote', 'get-url', name], { cwd: ROOT, stdio: 'ignore' }).status === 0;
  run(git, ['remote', ...(exists ? ['set-url', name, url] : ['add', name, url])]);
}

function syncRepos() {
  const git = findGit();
  ensureGitHistory(git);
  ensureRemote(git, 'origin', WEB_REMOTE);
  ensureRemote(git, 'apk', APK_REMOTE);
  run(git, ['add', '-A']);
  const status = spawnSync(git, ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
  if (status) {
    run(git, ['commit', '-m', `Evolua v${VERSION}`]);
  } else {
    console.log('Sem alterações locais para commit.');
  }
  run(git, ['push', 'origin', 'main']);
  // O repositório de APK começou só com um README; sincronizamos a branch main inteira.
  run(git, ['push', 'apk', 'main', '--force']);
}

async function getExpoSession() {
  const statePath = path.join(os.homedir(), '.expo', 'state.json');
  if (!fs.existsSync(statePath)) throw new Error('Não está logado no EAS. Rode "npx eas-cli login".');
  return JSON.parse(fs.readFileSync(statePath, 'utf8')).auth?.sessionSecret;
}

function runCapture(cmd, args, opts = {}) {
  const { executable, prefix } = resolveCommand(cmd);
  return spawnSync(executable, [...prefix, ...args], { cwd: ROOT, encoding: 'utf8', ...opts });
}

async function buildAndDownloadApk() {
  let buildId = process.env.EAS_BUILD_ID || null;
  if (!buildId) {
    console.log('\n▶ Gerando APK no EAS...');
    const result = runCapture(npxCmd, ['eas-cli', 'build', '-p', 'android', '--profile', 'preview', '--non-interactive', '--json'], {
      env: { ...process.env, EAS_NO_VCS: '1' },
    });
    const output = (result.stdout || '') + (result.stderr || '');
    if (result.status !== 0) throw new Error(`EAS build falhou:\n${output.slice(-800)}`);
    for (const line of (result.stdout || '').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) continue;
      try {
        const item = JSON.parse(trimmed);
        buildId = item.builds?.[0]?.id || item.buildId || item.id || buildId;
      } catch {
        // linha não é JSON
      }
    }
    if (!buildId) {
      const urlMatch = output.match(/builds\/([0-9a-f-]{36})/i);
      buildId = urlMatch?.[1] ?? null;
    }
    if (!buildId) throw new Error(`Não foi possível identificar o id do build no retorno do EAS:\n${output.slice(-800)}`);
  }

  const session = await getExpoSession();
  const q = 'query($id: ID!) { builds { byId(buildId: $id) { id status appVersion artifacts { applicationArchiveUrl } } } }';
  const res = await fetch('https://api.expo.dev/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'expo-session': session },
    body: JSON.stringify({ query: q, variables: { id: buildId } }),
  });
  const data = await res.json();
  const build = data.data?.builds?.byId;
  const url = build?.artifacts?.applicationArchiveUrl;
  if (!url) throw new Error(`Artefato do APK indisponível: ${JSON.stringify(build)}`);

  const apk = Buffer.from(await (await fetch(url)).arrayBuffer());
  fs.mkdirSync(path.dirname(LOCAL_APK), { recursive: true });
  fs.writeFileSync(LOCAL_APK, apk);
  fs.writeFileSync(DESKTOP_APK, apk);
  console.log(`APK v${build.appVersion} salvo em ${LOCAL_APK} e ${DESKTOP_APK} (${(apk.length / 1048576).toFixed(1)} MB)`);

  if (process.env.GITHUB_TOKEN) {
    run(process.execPath, [
      path.join(ROOT, 'scripts', 'publish-release.mjs'),
      `v${VERSION}`,
      LOCAL_APK,
      `Evolua v${VERSION}`,
    ]);
  } else {
    console.log(`\nPara publicar o Release no GitHub (atualização automática no Android), rode:\n  $env:GITHUB_TOKEN='seu-token'; npm run release:apk -- v${VERSION} ${LOCAL_APK}`);
  }
}

console.log(`=== Publicar Evolua v${VERSION} ===`);
run(npmCmd, ['run', 'export:web']);
if (!NO_GIT) syncRepos();
if (!NO_APK) await buildAndDownloadApk();
console.log('\nConcluído! A PWA é publicada automaticamente pelo GitHub Actions no web repo.');
