import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { createDemoData } from '@/data/seed';
import {
  CLOUD_ENABLED,
  hasUsableCachedSession,
  loadCachedSession,
  restoreSession as restoreCloudSession,
  signIn as cloudSignIn,
  signOut as cloudSignOut,
  signUp as cloudSignUp,
  type CloudUser,
} from '@/services/neon';
import { loadAppData, emptyAppData, profileNameCustomizedKey, removeAppData, saveAppData, STORAGE_KEY, userDataKey, userSyncKey } from './storage';

export type AuthStatus = 'loading' | 'authenticated' | 'local';

interface AuthContextValue {
  status: AuthStatus;
  user: CloudUser | null;
  cloudEnabled: boolean;
  /** Usuário escolheu ficar sem conta neste dispositivo. */
  localMode: boolean;
  /** Chave de armazenamento efetiva para os dados do app. */
  dataKey: string;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string) => Promise<void>;
  continueLocal: () => Promise<void>;
  enterCloudMode: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Registra que o usuário editou o nome de exibição manualmente. */
  markProfileNameCustomized: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_MODE_KEY = '@evolua/local-mode/v1';

/** Transfere o histórico local (sem conta) para a conta ao entrar pela primeira vez. */
async function migrateLegacyLocalData(userId: string): Promise<void> {
  const key = userDataKey(userId);
  try {
    const existing = await loadAppData(key);
    if (existing) return;
    const legacyRaw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!legacyRaw) return;
    const legacy = await loadAppData(STORAGE_KEY);
    if (!legacy) return;
    await saveAppData({ ...legacy, profile: { ...legacy.profile, updatedAt: new Date().toISOString() } }, key);
    await removeAppData(STORAGE_KEY);
  } catch {
    // A migração não pode bloquear o login; a sincronização seguirá com os dados da conta.
  }
}

/**
 * Repara contas cujo perfil foi contaminado por versões antigas do sincronizador
 * (que copiavam o nome da última conta criada). O nome vindo do Neon Auth é
 * sempre o que a pessoa digitou no cadastro, independente de evolua_profiles.
 * Só altera se o usuário nunca editou o nome manualmente em Configurações.
 */
async function healProfileName(user: CloudUser): Promise<void> {
  try {
    const customized = await AsyncStorage.getItem(profileNameCustomizedKey(user.id));
    if (customized === '1') return;
    const key = userDataKey(user.id);
    const existing = await loadAppData(key);
    if (!existing) return;
    if (existing.profile.name === user.name) return;
    await saveAppData(
      {
        ...existing,
        profile: { ...existing.profile, name: user.name, updatedAt: new Date().toISOString() },
      },
      key,
    );
  } catch {
    // reparo é best-effort; não bloqueia o login
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(CLOUD_ENABLED ? 'loading' : 'local');
  const [user, setUser] = useState<CloudUser | null>(null);
  const [localMode, setLocalMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!CLOUD_ENABLED) {
        if (!cancelled) setStatus('local');
        return;
      }
      try {
        const flag = await AsyncStorage.getItem(LOCAL_MODE_KEY);
        if (flag === '1') {
          if (!cancelled) {
            setLocalMode(true);
            setStatus('local');
          }
          return;
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          if (!cancelled && (await hasUsableCachedSession())) {
            const cached = await loadCachedSession();
            if (cached) {
              setUser(cached.user);
              setStatus('authenticated');
              return;
            }
          }
          if (!cancelled) setStatus('local');
          return;
        }
        const restored = await restoreCloudSession();
        if (!cancelled) {
          if (restored) {
            await healProfileName(restored);
            setUser(restored);
            setStatus('authenticated');
          } else {
            setStatus('local');
          }
        }
      } catch {
        // Sem conexão na abertura: usa a sessão em cache se o token ainda for válido.
        if (!cancelled && (await hasUsableCachedSession())) {
          const cached = await loadCachedSession();
          if (cached) {
            setUser(cached.user);
            setStatus('authenticated');
            return;
          }
        }
        if (!cancelled) setStatus('local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const logged = await cloudSignIn({ email, password });
    // Conta existente: não migra o histórico local deste aparelho (que pode ser de outro
    // modo/sessão) nem semeia demo antes de baixar os dados reais da nuvem.
    const key = userDataKey(logged.id);
    if ((await loadAppData(key)) === null) {
      const fresh = emptyAppData();
      fresh.profile.name = logged.name;
      await saveAppData(fresh, key);
    }
    await healProfileName(logged);
    await AsyncStorage.removeItem(LOCAL_MODE_KEY);
    setLocalMode(false);
    setUser(logged);
    setStatus('authenticated');
  }, []);

  const signUp = useCallback(async (email: string, password: string, name?: string) => {
    const created = await cloudSignUp({ email, password, name });
    await migrateLegacyLocalData(created.id);
    // Conta nova: garante perfil próprio desde o primeiro render (não herda nome de
    // outra conta que possa ter sido lida por conta de políticas de leitura do Rank).
    const key = userDataKey(created.id);
    if ((await loadAppData(key)) === null) {
      const fresh = createDemoData();
      fresh.profile.name = created.name;
      fresh.profile.updatedAt = new Date().toISOString();
      await saveAppData(fresh, key);
    }
    await AsyncStorage.removeItem(LOCAL_MODE_KEY);
    setLocalMode(false);
    setUser(created);
    setStatus('authenticated');
  }, []);

  const continueLocal = useCallback(async () => {
    await AsyncStorage.setItem(LOCAL_MODE_KEY, '1');
    setLocalMode(true);
    setUser(null);
    setStatus('local');
  }, []);

  const enterCloudMode = useCallback(async () => {
    await AsyncStorage.removeItem(LOCAL_MODE_KEY);
    setLocalMode(false);
  }, []);

  const signOut = useCallback(async () => {
    const current = user;
    await cloudSignOut();
    if (current) {
      await removeAppData(userDataKey(current.id));
      await removeAppData(userSyncKey(current.id));
    }
    await AsyncStorage.setItem(LOCAL_MODE_KEY, '1');
    setLocalMode(true);
    setUser(null);
    setStatus('local');
  }, [user]);

  const markProfileNameCustomized = useCallback(async () => {
    if (user) await AsyncStorage.setItem(profileNameCustomizedKey(user.id), '1');
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      cloudEnabled: CLOUD_ENABLED,
      localMode,
      dataKey: status === 'authenticated' && user ? userDataKey(user.id) : STORAGE_KEY,
      signIn,
      signUp,
      continueLocal,
      enterCloudMode,
      signOut,
      markProfileNameCustomized,
    }),
    [status, user, localMode, signIn, signUp, continueLocal, enterCloudMode, signOut, markProfileNameCustomized],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return context;
}
