/** Regras puras para interpretar releases do GitHub e comparar versões do app. */

export interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size?: number;
}

export interface GithubRelease {
  tag_name: string;
  name?: string | null;
  body?: string | null;
  prerelease?: boolean;
  draft?: boolean;
  assets?: ReleaseAsset[];
}

export interface AppUpdateInfo {
  /** Versão sem o prefixo "v" (ex.: "1.0.2"). */
  version: string;
  tag: string;
  apkUrl: string;
  notes: string;
  sizeMb: number | null;
}

/** Remove prefixo "v" e sufixos, deixando apenas major.minor.patch. */
export function normalizeVersion(raw: string): string {
  const match = raw.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)/);
  return match ? `${Number(match[1])}.${Number(match[2])}.${Number(match[3])}` : '';
}

/** Retorna -1 se a < b, 0 se iguais, 1 se a > b. */
export function compareVersions(a: string, b: string): number {
  const left = normalizeVersion(a).split('.').map(Number);
  const right = normalizeVersion(b).split('.').map(Number);
  for (let index = 0; index < 3; index++) {
    const diff = (left[index] || 0) - (right[index] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
  const cleanLatest = normalizeVersion(latest);
  const cleanCurrent = normalizeVersion(current);
  if (!cleanLatest || !cleanCurrent) return false;
  return compareVersions(cleanLatest, cleanCurrent) > 0;
}

/** Prefere um asset chamado Evolua.apk, senão o primeiro .apk da release. */
export function findApkAsset(assets: ReleaseAsset[] | undefined): ReleaseAsset | null {
  if (!Array.isArray(assets)) return null;
  const apks = assets.filter(
    (asset) =>
      typeof asset.name === 'string' &&
      typeof asset.browser_download_url === 'string' &&
      asset.name.toLowerCase().endsWith('.apk'),
  );
  return apks.find((asset) => asset.name.toLowerCase() === 'evolua.apk') ?? apks[0] ?? null;
}

/** Converte a resposta de /releases/latest em info de atualização, se aplicável. */
export function parseLatestRelease(raw: unknown, currentVersion: string): AppUpdateInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const release = raw as GithubRelease;
  if (release.draft || release.prerelease) return null;

  const version = normalizeVersion(release.tag_name || release.name || '');
  if (!version || !isNewerVersion(version, currentVersion)) return null;

  const apk = findApkAsset(release.assets);
  if (!apk) return null;

  return {
    version,
    tag: release.tag_name || `v${version}`,
    apkUrl: apk.browser_download_url,
    notes: (release.body || '').trim().slice(0, 600),
    sizeMb: typeof apk.size === 'number' && apk.size > 0 ? Math.round(apk.size / (1024 * 1024)) : null,
  };
}
