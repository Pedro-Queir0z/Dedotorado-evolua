import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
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

  // Converte file:// em content:// via FileProvider do expo-file-system (exigido pelo Android moderno).
  const contentUri = await getContentUriAsync(file.uri);
  const flags = 1 | 0x10000000; // FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK
  const mimeType = 'application/vnd.android.package-archive';

  // Abre diretamente o instalador do sistema, sem passar pela folha de compartilhamento.
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: mimeType,
      flags,
    });
    return;
  } catch {
    // Alguns fabricantes exigem ACTION_INSTALL_PACKAGE.
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.INSTALL_PACKAGE', {
        data: contentUri,
        type: mimeType,
        flags,
      });
      return;
    } catch {
      // Último recurso: compartilhamento (o usuário escolhe "Instalar").
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Não foi possível abrir o instalador neste dispositivo.');
      }
      await Sharing.shareAsync(file.uri, {
        mimeType,
        dialogTitle: `Instalar Evolua ${info.version}`,
      });
    }
  }
}
