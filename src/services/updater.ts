import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import appJson from '../../app.json';
import { parseLatestRelease, type AppUpdateInfo } from '@/domain/updater';

const REPO = (process.env.EXPO_PUBLIC_UPDATE_REPO || '').trim();

export const UPDATES_ENABLED = Boolean(REPO);
export const INSTALLED_VERSION = appJson.expo.version || '1.0.0';

export interface UpdateCheckResult {
  info: AppUpdateInfo | null;
  error?: string;
}

/** Consulta os releases públicos do repositório configurado no GitHub. */
export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  if (!UPDATES_ENABLED) return { info: null };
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

/** Baixa o APK do release e abre a tela de instalação do Android. */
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

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Não foi possível abrir o instalador neste dispositivo.');
  }

  // O expo-sharing gera a content:// URI exigida pelo Android moderno e abre o instalador.
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/vnd.android.package-archive',
    dialogTitle: `Instalar Evolua ${info.version}`,
  });
}
