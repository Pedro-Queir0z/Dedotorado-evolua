import { Platform } from 'react-native';

import type { AppData } from '@/domain/types';

/** Exporta um JSON legível com todos os dados do app para o usuário guardar onde quiser. */
export async function exportBackup(data: AppData, label: string): Promise<'downloaded' | 'shared'> {
  const date = new Date().toISOString().slice(0, 10);
  const fileName = `evolua-backup-${date}.json`;
  const payload = JSON.stringify(
    {
      app: 'Evolua',
      exportedAt: new Date().toISOString(),
      account: label,
      data,
    },
    null,
    2,
  );

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'downloaded';
  }

  if (typeof navigator !== 'undefined' && 'share' in navigator && typeof navigator.share === 'function') {
    const file = new File([payload], fileName, { type: 'application/json' });
    await navigator.share({ files: [file], title: 'Backup do Evolua' });
    return 'shared';
  }

  throw new Error('Compartilhamento de arquivo indisponível neste dispositivo.');
}
