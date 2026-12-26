import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppUpdateInfo } from '@/domain/updater';
import { checkForAppUpdate, downloadAndInstallUpdate, UPDATES_ENABLED } from '@/services/updater';

const LAST_CHECK_KEY = '@evolua/update-last-check/v1';
const DISMISSED_KEY = '@evolua/update-dismissed/v1';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

interface UpdateContextValue {
  enabled: boolean;
  info: AppUpdateInfo | null;
  checking: boolean;
  installing: boolean;
  progress: number;
  error: string | null;
  lastCheckedAt: string | null;
  dismissedVersion: string | null;
  check: (force?: boolean) => Promise<AppUpdateInfo | null>;
  install: () => Promise<void>;
  dismiss: (version: string) => void;
}

const UpdateContext = createContext<UpdateContextValue | null>(null);

/** Estado compartilhado de atualizações (Home e Configurações usam o mesmo resultado). */
export function UpdateProvider({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<AppUpdateInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);

  const check = useCallback(async (force = false) => {
    if (!UPDATES_ENABLED) return null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    if (!force && lastCheckedAt && Date.now() - Date.parse(lastCheckedAt) < CHECK_INTERVAL_MS) {
      return info;
    }
    setChecking(true);
    setError(null);
    const result = await checkForAppUpdate();
    setInfo(result.info);
    if (result.error) setError(result.error);
    const nowIso = new Date().toISOString();
    setLastCheckedAt(nowIso);
    AsyncStorage.setItem(LAST_CHECK_KEY, nowIso).catch(() => {});
    setChecking(false);
    return result.info;
  }, [info, lastCheckedAt]);

  const dismiss = useCallback((version: string) => {
    setDismissedVersion(version);
    AsyncStorage.setItem(DISMISSED_KEY, version).catch(() => {});
  }, []);

  const install = useCallback(async () => {
    if (!info || installing) return;
    setInstalling(true);
    setProgress(0);
    setError(null);
    try {
      await downloadAndInstallUpdate(info, setProgress);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Não foi possível instalar a atualização.');
    } finally {
      setInstalling(false);
    }
  }, [info, installing]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [last, dismissed] = await AsyncStorage.multiGet([LAST_CHECK_KEY, DISMISSED_KEY]);
      if (cancelled) return;
      if (last[1]) setLastCheckedAt(last[1]);
      if (dismissed[1]) setDismissedVersion(dismissed[1]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Verifica automaticamente uma vez por período, sem bloquear a abertura.
  useEffect(() => {
    if (!UPDATES_ENABLED) return;
    const timer = setTimeout(() => void check(false), 1500);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<UpdateContextValue>(
    () => ({
      enabled: UPDATES_ENABLED,
      info,
      checking,
      installing,
      progress,
      error,
      lastCheckedAt,
      dismissedVersion,
      check,
      install,
      dismiss,
    }),
    [info, checking, installing, progress, error, lastCheckedAt, dismissedVersion, check, install, dismiss],
  );

  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>;
}

export function useAppUpdate(_options?: { autoCheck?: boolean }): UpdateContextValue {
  const context = useContext(UpdateContext);
  if (!context) throw new Error('useAppUpdate precisa estar dentro de <UpdateProvider>.');
  return context;
}
