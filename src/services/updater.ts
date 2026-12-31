import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

import appJson from '../../app.json';
import { parseLatestRelease, type AppUpdateInfo } from '@/domain/updater';

const REPO = (process.env.EXPO_PUBLIC_UPDATE_REPO || '').trim();
const APK_MIME = 'application/vnd.android.package-archive';
const FLAG_GRANT_READ_URI_PERMISSION = 1;
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;
const FLAGS = FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK;

export const UPDATES_ENABLED = Boolean(REPO);
export const INSTALLED_VERSION = appJson.expo.version || '1.0.0';

export interface UpdateCheckResult {
  info: AppUpdateInfo | null;
  error?: string;
}

/** Consulta os releases públicos do repositório configurado no GitHub. */
export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  if (!UPDATES_ENABLED) return { info: null };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { info: null };
  try {
    // /releases?per_page=1 retorna 200 [] quando ainda não há releases (sem 404 no console).
    const response = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=1`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Evolua-App',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 403) {
      return { info: null, error: 'Limite de consultas do GitHub atingido. Tente novamente mais tarde.' };
    }
    if (!response.ok) {
      return { info: null, error: `Não foi possível verificar atualizações (${response.status}).` };
    }

    const releases = await response.json();
    const latest = Array.isArray(releases) ? releases[0] : null;
    return { info: parseLatestRelease(latest, INSTALLED_VERSION) };
  } catch {
    return { info: null, error: 'Sem conexão para verificar atualizações.' };
  }
}

/**
 * Baixa o APK do release e abre o instalador do Android diretamente.
 * Nunca usa expo-sharing (isso abriria WhatsApp/Gmail em vez do instalador).
 */
export async function downloadAndInstallUpdate(
  info: AppUpdateInfo,
  onProgress?: (percent: number) => void,
): Promise<void> {
  if (Platform.OS !== 'android') {
    throw new Error('A instalação de APK está disponível apenas no Android.');
  }
  const destination = new File(Paths.cache, `Evolua-${info.version}.apk`);
  const file = await File.downloadFileAsync(info.apkUrl, destination, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (onProgress && totalBytes > 0) onProgress(Math.round((bytesWritten / totalBytes) * 100));
    },
  });

  // FileProvider do expo-file-system converte file:// em content:// com permissão de leitura.
  const contentUri = await getContentUriAsync(file.uri);

  const attempts: Array<Parameters<typeof IntentLauncher.startActivityAsync>> = [
    // 1. Instalador do sistema (evita o seletor "Abrir com..." / compartilhamento).
    ['android.intent.action.VIEW', { data: contentUri, flags: FLAGS, packageName: 'com.android.packageinstaller' }],
    // 2. VIEW com MIME explícito para fabricantes que usam outro instalador.
    ['android.intent.action.VIEW', { data: contentUri, type: APK_MIME, flags: FLAGS }],
    // 3. Ação legada de instalação.
    ['android.intent.action.INSTALL_PACKAGE', { data: contentUri, type: APK_MIME, flags: FLAGS }],
  ];

  for (const [action, params] of attempts) {
    try {
      await IntentLauncher.startActivityAsync(action, params);
      return;
    } catch {
      // tenta a próxima forma de abrir o instalador
    }
  }

  // Se chegou aqui, o Android provavelmente bloqueou "instalar apps desconhecidos".
  try {
    await IntentLauncher.startActivityAsync('android.settings.MANAGE_UNKNOWN_APP_SOURCES', {
      data: 'package:com.evolua.app',
      flags: FLAG_ACTIVITY_NEW_TASK,
    });
  } catch {
    // não foi possível abrir as configurações
  }
  throw new Error(
    'Não foi possível abrir o instalador. Permita "Instalar aplicativos desconhecidos" para o Evolua nas configurações do Android e tente novamente.',
  );
}
