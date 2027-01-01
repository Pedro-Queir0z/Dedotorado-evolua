import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  buildUpsertPayloads,
  computeTombstones,
  createSyncState,
  mergeRemoteIntoAppData,
  parseRemotePull,
  type SyncState,
} from '@/domain/sync';
import type { AppData } from '@/domain/types';
import { pullRemote, pushRows } from '@/services/neon';
import { useAuth } from './AuthProvider';
import { useGym } from './GymProvider';
import { userSyncKey } from './storage';

export type SyncPhase = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncContextValue {
  enabled: boolean;
  phase: SyncPhase;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  syncNow: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

function normalizeSyncState(raw: unknown): SyncState {
  const base = createSyncState();
  if (!raw || typeof raw !== 'object') return base;
  const candidate = raw as Record<string, unknown>;
  const tombstones =
    candidate.tombstones && typeof candidate.tombstones === 'object'
      ? (candidate.tombstones as SyncState['tombstones'])
      : base.tombstones;
  return {
    cursor: typeof candidate.cursor === 'string' ? candidate.cursor : null,
    tombstones: {
      exercises: tombstoneMap(tombstones.exercises),
      strengthSessions: tombstoneMap(tombstones.strengthSessions),
      cardioSessions: tombstoneMap(tombstones.cardioSessions),
    },
    lastSyncedAt: typeof candidate.lastSyncedAt === 'string' ? candidate.lastSyncedAt : null,
    lastError: typeof candidate.lastError === 'string' ? candidate.lastError : null,
  };
}

function tombstoneMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string') result[key] = value;
  }
  return result;
}

function tombstoneCount(state: SyncState): number {
  return (
    Object.keys(state.tombstones.exercises).length +
    Object.keys(state.tombstones.strengthSessions).length +
    Object.keys(state.tombstones.cardioSessions).length
  );
}

function isOfflineFailure(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (message.includes('conexão') || message.includes('network') || message.includes('fetch')) return true;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return false;
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const { data, hydrated, changeToken, applyRemoteData } = useGym();
  const enabled = status === 'authenticated' && Boolean(user);
  const userId = user?.id ?? null;

  const [phase, setPhase] = useState<SyncPhase>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  const stateRef = useRef<SyncState>(createSyncState());
  const dataRef = useRef<AppData>(data);
  const previousDataRef = useRef<AppData>(data);
  const syncingRef = useRef(false);
  const queuedRef = useRef(false);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  dataRef.current = data;

  const persistState = useCallback(async (id: string, state: SyncState) => {
    try {
      await AsyncStorage.setItem(userSyncKey(id), JSON.stringify(state));
    } catch {
      // Estado de sync pode ser reconstruído; não bloqueia o app.
    }
  }, []);

  const refreshPending = useCallback(() => {
    setPendingCount(Math.max(dirtyRef.current ? 1 : 0, tombstoneCount(stateRef.current)));
  }, []);

  const runSync = useCallback(async () => {
    if (!enabled || !userId || !hydrated) return;
    if (syncingRef.current) {
      queuedRef.current = true;
      return;
    }

    syncingRef.current = true;
    setPhase('syncing');

    try {
      const nowIso = new Date().toISOString();
      const state = stateRef.current;
      const localSnapshot = dataRef.current;

      // 1. Baixa alterações do servidor e mescla com o estado local (LWW).
      const pulled = await pullRemote(state.cursor, userId);
      const parsed = parseRemotePull(pulled, userId);
      const merged = mergeRemoteIntoAppData(localSnapshot, parsed, state.tombstones, nowIso);

      // 2. Envia o estado mesclado + tombstones de exclusões locais.
      const payloads = buildUpsertPayloads(userId, merged.data, merged.tombstones, nowIso);
      await pushRows('evolua_profiles', payloads.profiles);
      await pushRows('evolua_exercises', payloads.exercises);
      await pushRows('evolua_strength_sessions', payloads.strengthSessions);
      await pushRows('evolua_cardio_sessions', payloads.cardioSessions);
      await pushRows('evolua_weekly_plans', payloads.weeklyPlans);

      const nextState: SyncState = {
        cursor: parsed.maxServerUpdatedAt ?? state.cursor ?? nowIso,
        tombstones: createSyncState().tombstones,
        lastSyncedAt: nowIso,
        lastError: null,
      };
      stateRef.current = nextState;
      await persistState(userId, nextState);

      dirtyRef.current = false;
      previousDataRef.current = merged.data;
      if (JSON.stringify(merged.data) !== JSON.stringify(localSnapshot)) {
        applyRemoteData(merged.data);
      }

      setLastSyncedAt(nowIso);
      setLastError(null);
      setPhase('synced');
      refreshPending();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível sincronizar com a nuvem.';
      stateRef.current = { ...stateRef.current, lastError: message };
      if (userId) await persistState(userId, stateRef.current);
      setLastError(message);
      setPhase(isOfflineFailure(error) ? 'offline' : 'error');
      refreshPending();
    } finally {
      syncingRef.current = false;
      if (queuedRef.current) {
        queuedRef.current = false;
        void runSync();
      }
    }
  }, [enabled, userId, hydrated, applyRemoteData, persistState, refreshPending]);

  // Carrega o estado de sync da conta e dispara o primeiro ciclo (pull antes de push).
  useEffect(() => {
    if (!enabled || !userId || !hydrated) {
      stateRef.current = createSyncState();
      dirtyRef.current = false;
      setPhase('idle');
      setLastSyncedAt(null);
      setLastError(null);
      setPendingCount(0);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(userSyncKey(userId));
        if (cancelled) return;
        stateRef.current = raw ? normalizeSyncState(JSON.parse(raw)) : createSyncState();
        previousDataRef.current = dataRef.current;
        setLastSyncedAt(stateRef.current.lastSyncedAt);
        setLastError(null);
        refreshPending();
        void runSync();
      } catch {
        if (!cancelled) stateRef.current = createSyncState();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, userId, hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Detecta exclusões locais por diff e agenda o envio.
  useEffect(() => {
    if (!enabled || !userId || !hydrated || changeToken === 0) return;
    const previous = previousDataRef.current;
    const next = dataRef.current;
    if (previous === next) return;

    const nowIso = new Date().toISOString();
    stateRef.current = {
      ...stateRef.current,
      tombstones: computeTombstones(previous, next, stateRef.current.tombstones, nowIso),
    };
    previousDataRef.current = next;
    dirtyRef.current = true;
    refreshPending();
    void persistState(userId, stateRef.current);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runSync();
    }, 1200);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [changeToken, enabled, userId, hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sincroniza ao voltar para o app ou recuperar a conexão.
  useEffect(() => {
    if (!enabled) return;
    const handleAppState = (state: string) => {
      if (state === 'active') void runSync();
    };
    const handleOnline = () => void runSync();

    const subscription = AppState.addEventListener('change', handleAppState);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('focus', handleOnline);
    }

    return () => {
      subscription.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('focus', handleOnline);
      }
    };
  }, [enabled, runSync]);

  const value = useMemo<SyncContextValue>(
    () => ({
      enabled,
      phase,
      pendingCount,
      lastSyncedAt,
      lastError,
      syncNow: runSync,
    }),
    [enabled, phase, pendingCount, lastSyncedAt, lastError, runSync],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const context = useContext(SyncContext);
  if (!context) throw new Error('useSync precisa estar dentro de <SyncProvider>.');
  return context;
}
