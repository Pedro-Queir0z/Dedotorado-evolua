/**
 * Gera o aplicativo desktop do Evolua com Electron Packager.
 *
 * Pré-requisito: a exportação web precisa existir em `dist/`
 * (o script `npm run desktop:package` já roda o export antes).
 *
 * Uso:
 *   node scripts/package-desktop.mjs [--platform=win32] [--arch=x64]
 *
 * Saída: release/Evolua-<platform>-<arch>/Evolua.exe (Windows)
 */

import { packager } from '@electron/packager';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAGING = path.join(ROOT, 'build', 'desktop-app');
const RELEASE = path.join(ROOT, 'release');

function readArg(name, fallback) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((value) => value.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : fallback;
}

const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const electronPkg = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'node_modules', 'electron', 'package.json'), 'utf8'),
);

const platform = readArg('platform', process.platform === 'win32' ? 'win32' : process.platform);
const arch = readArg('arch', process.arch === 'arm64' ? 'arm64' : 'x64');

const distDir = path.join(ROOT, 'dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Exportação web não encontrada em dist/. Rode "npm run export:web" antes.');
  process.exit(1);
}

// 1. Prepara uma pasta limpa com apenas o necessário para o app desktop.
fs.rmSync(STAGING, { recursive: true, force: true });
fs.mkdirSync(STAGING, { recursive: true });

fs.writeFileSync(
  path.join(STAGING, 'package.json'),
  `${JSON.stringify(
    {
      name: 'evolua',
      productName: 'Evolua',
      version: rootPkg.version,
      description: 'Evolua — treinos, cardio e evolução',
      author: 'Evolua',
      license: 'MIT',
      private: true,
      main: 'main.cjs',
    },
    null,
    2,
  )}\n`,
);

fs.copyFileSync(path.join(ROOT, 'desktop', 'main.cjs'), path.join(STAGING, 'main.cjs'));
fs.copyFileSync(path.join(ROOT, 'assets', 'images', 'icon.png'), path.join(STAGING, 'icon.png'));
fs.cpSync(distDir, path.join(STAGING, 'dist'), { recursive: true });

// 2. Empacota com o binário do Electron já instalado no projeto.
fs.mkdirSync(RELEASE, { recursive: true });

const iconPath = path.join(ROOT, 'assets', 'images', 'icon.ico');
const win32metadata =
  platform === 'win32'
    ? {
        CompanyName: 'Evolua',
        FileDescription: 'Evolua — Treinos e evolução',
        ProductName: 'Evolua',
        OriginalFilename: 'Evolua.exe',
        InternalName: 'Evolua',
        'requested-execution-level': 'asInvoker',
      }
    : undefined;

console.log(`Empacotando Evolua ${rootPkg.version} para ${platform}/${arch} (Electron ${electronPkg.version})...`);

const appPaths = await packager({
  dir: STAGING,
  out: RELEASE,
  name: 'Evolua',
  executableName: 'Evolua',
  appVersion: rootPkg.version,
  electronVersion: electronPkg.version,
  platform,
  arch,
  overwrite: true,
  asar: true,
  prune: true,
  quiet: true,
  icon: fs.existsSync(iconPath) ? iconPath : undefined,
  win32metadata,
});

console.log('Aplicativo gerado em:');
for (const appPath of appPaths) console.log(`  ${appPath}`);
