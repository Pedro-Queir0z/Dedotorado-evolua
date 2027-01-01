/**
 * Cliente leve para Neon Auth (Better Auth) e Neon Data API (PostgREST).
 *
 * Usamos fetch direto em vez do SDK para controlar a persistência da sessão
 * no AsyncStorage de forma uniforme em celular, web e Electron (onde cookies
 * entre origens não são confiáveis em React Native).
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  RemoteCardioSessionRow,
  RemoteExerciseRow,
  RemoteProfileRow,
  RemotePull,
  RemoteStrengthSessionRow,
  RemoteWeeklyPlanRow,
} from '@/domain/sync';

const AUTH_URL = (process.env.EXPO_PUBLIC_NEON_AUTH_URL || '').replace(/\/+$/, '');
const DATA_API_URL = (process.env.EXPO_PUBLIC_NEON_DATA_API_URL || '').replace(/\/+$/, '');

export const CLOUD_ENABLED = Boolean(AUTH_URL && DATA_API_URL);
export const AUTH_SESSION_KEY = '@evolua/auth/v1';

/** No React Native o navegador não guarda cookies; persistimos o cookie de sessão manualmente. */
const AUTH_COOKIE_KEY = '@evolua/auth-cookie/v1';
const NATIVE_ORIGIN = 'http://localhost:8081';

const TOKEN_REFRESH_BUFFER_MS = 90_000;
const PULL_OVERLAP_MS = 2 * 60 * 1000;
const PAGE_SIZE = 1000;
const BATCH_SIZE = 150;

export interface CloudUser {
  id: string;
  email: string;
  name: string;
}

interface StoredSession {
  jwt: string;
  user: CloudUser;
  savedAt: string;
}

export class CloudError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'CloudError';
  }
}

let cachedSession: StoredSession | null = null;
let cookieHeader: string | null = null;

function looksLikeJwt(value: string | null): value is string {
  if (!value) return false;
  const parts = value.split('.');
  return parts.length === 3 && parts[0].startsWith('eyJ');
}

function friendlyAuthError(code: string | undefined, fallback: string, status: number): string {
  const known: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
    USER_ALREADY_EXISTS: 'Já existe uma conta com esse e-mail.',
    EMAIL_ALREADY_IN_USE: 'Já existe uma conta com esse e-mail.',
    PASSWORD_TOO_SHORT: 'A senha precisa ter pelo menos 8 caracteres.',
    INVALID_EMAIL: 'Informe um e-mail válido.',
    TOO_MANY_REQUESTS: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
    EMAIL_NOT_VERIFIED: 'Confirme seu e-mail antes de entrar.',
  };
  if (code && known[code]) return known[code];
  if (status === 401) return 'E-mail ou senha incorretos.';
  if (status === 409) return 'Já existe uma conta com esse e-mail.';
  return fallback || 'Não foi possível completar a operação. Tente novamente.';
}

function parseUser(raw: unknown): CloudUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const id = typeof candidate.id === 'string' ? candidate.id : '';
  const email = typeof candidate.email === 'string' ? candidate.email : '';
  if (!id || !email) return null;
  const name =
    typeof candidate.name === 'string' && candidate.name.trim()
      ? candidate.name.trim()
      : email.split('@')[0] || 'Atleta';
  return { id, email, name };
}

function getJwtExpiryMs(jwt: string): number | null {
  try {
    const payload = jwt.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(
      typeof atob === 'function'
        ? atob(base64)
        : Buffer.from(base64, 'base64').toString('utf8'),
    ) as { exp?: number };
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

function isJwtUsable(jwt: string): boolean {
  const expiry = getJwtExpiryMs(jwt);
  return expiry == null || expiry - TOKEN_REFRESH_BUFFER_MS > Date.now();
}

function validateSession(value: unknown): StoredSession | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Record<string, unknown>;
  const jwt = typeof candidate.jwt === 'string' ? candidate.jwt : '';
  const user = parseUser(candidate.user);
  if (!jwt || !user) return null;
  return {
    jwt,
    user,
    savedAt: typeof candidate.savedAt === 'string' ? candidate.savedAt : new Date().toISOString(),
  };
}

async function persistSession(session: StoredSession): Promise<void> {
  cachedSession = session;
  try {
    await AsyncStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Se o armazenamento falhar, a sessão em memória ainda funciona nesta execução.
  }
}

async function clearPersistedSession(): Promise<void> {
  cachedSession = null;
  cookieHeader = null;
  try {
    await AsyncStorage.multiRemove([AUTH_SESSION_KEY, AUTH_COOKIE_KEY]);
  } catch {
    // Ignora falha de remoção.
  }
}

export async function loadCachedSession(): Promise<StoredSession | null> {
  if (cachedSession) return cachedSession;
  try {
    const [raw, cookie] = await AsyncStorage.multiGet([AUTH_SESSION_KEY, AUTH_COOKIE_KEY]);
    cookieHeader = cookie[1] || null;
    cachedSession = raw[1] ? validateSession(JSON.parse(raw[1])) : null;
  } catch {
    cachedSession = null;
  }
  return cachedSession;
}

export async function hasUsableCachedSession(): Promise<boolean> {
  const stored = await loadCachedSession();
  return Boolean(stored && isJwtUsable(stored.jwt));
}

function assertCloudEnabled(): void {
  if (!CLOUD_ENABLED) {
    throw new CloudError('Sincronização online não está configurada neste build.');
  }
}

async function authRequest(
  path: string,
  options: { method?: string; body?: Record<string, unknown>; jwt?: string | null } = {},
): Promise<{ data: Record<string, unknown> | null; jwt: string | null }> {
  assertCloudEnabled();
  await loadCachedSession();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (Platform.OS !== 'web') headers.Origin = NATIVE_ORIGIN;
  if (options.body) headers['Content-Type'] = 'application/json';
  if (cookieHeader) headers.Cookie = cookieHeader;

  let response: Response;
  try {
    response = await fetch(`${AUTH_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      credentials: 'include',
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new CloudError('O servidor de contas demorou a responder. Tente novamente.', 0, 'TIMEOUT');
    }
    throw new CloudError(
      'Não foi possível conectar ao servidor de contas. Verifique a internet e se este domínio está autorizado no Neon.',
      0,
      'NETWORK',
    );
  }

  // React Native expõe set-cookie; o navegador gerencia o cookie automaticamente.
  const setCookie = response.headers.get('set-cookie');
  if (setCookie && /session_token=/.test(setCookie)) {
    const value = setCookie.split(';')[0];
    if (/=;/.test(value) || /session_token=$/.test(value)) {
      cookieHeader = null;
      AsyncStorage.removeItem(AUTH_COOKIE_KEY).catch(() => {});
    } else {
      cookieHeader = value;
      AsyncStorage.setItem(AUTH_COOKIE_KEY, value).catch(() => {});
    }
  }

  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  try {
    const parsed = text ? JSON.parse(text) : null;
    if (parsed && typeof parsed === 'object') data = parsed as Record<string, unknown>;
  } catch {
    data = null;
  }

  const tokenValue = data && typeof data.token === 'string' ? data.token : null;
  const jwt = response.headers.get('set-auth-jwt') || (looksLikeJwt(tokenValue) ? tokenValue : null);

  if (!response.ok) {
    const code = typeof data?.code === 'string' ? data.code : undefined;
    const message = typeof data?.message === 'string' ? data.message : undefined;
    throw new CloudError(
      friendlyAuthError(code, message || '', response.status),
      response.status,
      code,
    );
  }

  return { data, jwt };
}

/** Obtém o JWT usado pelo Data API via /get-session (o token do login é opaco). */
async function fetchSessionJwt(): Promise<{ jwt: string; user: CloudUser } | null> {
  const { data, jwt } = await authRequest('/get-session');
  const user = parseUser(data?.user);
  if (!jwt || !user) return null;
  return { jwt, user };
}

export async function signUp(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<CloudUser> {
  const { data } = await authRequest('/sign-up/email', {
    method: 'POST',
    body: {
      email: input.email.trim().toLowerCase(),
      password: input.password,
      name: (input.name || input.email.split('@')[0] || 'Atleta').trim(),
    },
  });
  const user = parseUser(data?.user);
  if (!user) {
    throw new CloudError('Confirme seu e-mail (quando habilitado) e tente entrar.');
  }
  const session = await fetchSessionJwt();
  if (!session) {
    throw new CloudError('Cadastro criado. Confirme seu e-mail antes de entrar.');
  }
  await persistSession({ jwt: session.jwt, user: session.user, savedAt: new Date().toISOString() });
  return session.user;
}

export async function signIn(input: { email: string; password: string }): Promise<CloudUser> {
  const { data } = await authRequest('/sign-in/email', {
    method: 'POST',
    body: { email: input.email.trim().toLowerCase(), password: input.password },
  });
  const user = parseUser(data?.user);
  if (!user) {
    throw new CloudError('Não foi possível iniciar a sessão. Tente novamente.');
  }
  const session = await fetchSessionJwt();
  if (!session) {
    throw new CloudError('Confirme seu e-mail ou tente entrar novamente.');
  }
  await persistSession({ jwt: session.jwt, user: session.user, savedAt: new Date().toISOString() });
  return session.user;
}

/** Verifica a sessão (cookie no navegador ou cookie salvo no celular), atualizando o JWT. */
export async function restoreSession(): Promise<CloudUser | null> {
  const stored = await loadCachedSession();
  try {
    const session = await fetchSessionJwt();
    if (!session) {
      await clearPersistedSession();
      return null;
    }
    await persistSession({ jwt: session.jwt, user: session.user, savedAt: new Date().toISOString() });
    return session.user;
  } catch (error) {
    // Offline: mantém a sessão em cache se o JWT ainda for válido.
    if (error instanceof CloudError && (error.status === 401 || error.status === 403)) {
      await clearPersistedSession();
      return null;
    }
    if (stored && isJwtUsable(stored.jwt)) return stored.user;
    throw error;
  }
}

export async function signOut(): Promise<void> {
  try {
    await authRequest('/sign-out', { method: 'POST' });
  } catch {
    // Mesmo offline, a sessão local é encerrada.
  }
  await clearPersistedSession();
}

export async function refreshSessionJwt(): Promise<string> {
  const session = await fetchSessionJwt();
  if (!session) {
    await clearPersistedSession();
    throw new CloudError('Sua sessão expirou. Entre novamente.', 401, 'SESSION_EXPIRED');
  }
  await persistSession({ jwt: session.jwt, user: session.user, savedAt: new Date().toISOString() });
  return session.jwt;
}

export async function getValidJwt(): Promise<string> {
  const stored = await loadCachedSession();
  if (!stored) throw new CloudError('Entre na sua conta para sincronizar.', 401, 'NO_SESSION');
  if (isJwtUsable(stored.jwt)) return stored.jwt;
  return refreshSessionJwt();
}

async function dataApiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; prefer?: string; retry?: boolean } = {},
): Promise<T> {
  assertCloudEnabled();
  const jwt = await getValidJwt();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${jwt}`,
  };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.prefer) headers.Prefer = options.prefer;

  const pathWithSlash = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${DATA_API_URL}${pathWithSlash}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 401 && options.retry !== false) {
    try {
      await refreshSessionJwt();
    } catch {
      // Mantém o erro original se não for possível renovar.
    }
    return dataApiRequest<T>(path, { ...options, retry: false });
  }

  if (!response.ok) {
    const text = await response.text();
    let message = `Erro na sincronização (${response.status}).`;
    let errorCode: string | undefined;
    try {
      const parsed = JSON.parse(text) as { message?: string; details?: string; code?: string };
      errorCode = parsed.code;
      if (parsed.code === 'PGRST205') {
        message = 'Banco ainda não configurado: execute o SQL de migração no Neon.';
      } else if (parsed.message) {
        message = parsed.details || parsed.message;
      }
    } catch {
      // mantém mensagem genérica
    }
    throw new CloudError(message, response.status, errorCode);
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return [] as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : []) as T;
}

function cursorMinusOverlap(cursor: string | null): string | null {
  if (!cursor) return null;
  const ms = Date.parse(cursor);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms - PULL_OVERLAP_MS).toISOString();
}

export async function pullRemote(cursor: string | null, userId: string): Promise<RemotePull> {
  const since = cursorMinusOverlap(cursor);
  const filter = since ? `&server_updated_at=gte.${encodeURIComponent(since)}` : '';
  const query = `?select=*${filter}&order=server_updated_at.asc&limit=${PAGE_SIZE}`;
  // A migração 002 permite leitura pública de evolua_profiles para o Rank; por isso
  // o perfil sincronizado precisa ser filtrado ao dono da conta.
  const ownProfile = `&user_id=eq.${encodeURIComponent(userId)}`;

  const [profiles, exercises, strengthSessions, cardioSessions, weeklyPlans] = await Promise.all([
    dataApiRequest<RemoteProfileRow[]>(`/evolua_profiles${query}${ownProfile}`),
    paginate<RemoteExerciseRow>(`/evolua_exercises${query}`),
    paginate<RemoteStrengthSessionRow>(`/evolua_strength_sessions${query}`),
    paginate<RemoteCardioSessionRow>(`/evolua_cardio_sessions${query}`),
    dataApiRequest<RemoteWeeklyPlanRow[]>(`/evolua_weekly_plans${query}${ownProfile}`).catch((error) => {
      // Migração 003 ainda não aplicada: segue sincronizando o restante sem quebrar.
      if (error instanceof CloudError && (error.code === 'PGRST205' || error.status === 404)) return [];
      throw error;
    }),
  ]);

  return { profiles, exercises, strengthSessions, cardioSessions, weeklyPlans };
}

async function paginate<T>(baseQuery: string): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; offset < PAGE_SIZE * 10; offset += PAGE_SIZE) {
    const separator = baseQuery.includes('?') ? '&' : '?';
    const page = await dataApiRequest<T[]>(`${baseQuery}${separator}offset=${offset}`);
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return all;
}

export async function pushRows(
  table:
    | 'evolua_profiles'
    | 'evolua_exercises'
    | 'evolua_strength_sessions'
    | 'evolua_cardio_sessions'
    | 'evolua_weekly_plans',
  rows: Record<string, unknown>[],
): Promise<void> {
  assertCloudEnabled();
  const onConflict = table === 'evolua_profiles' || table === 'evolua_weekly_plans' ? 'user_id' : 'user_id,id';
  for (let index = 0; index < rows.length; index += BATCH_SIZE) {
    const batch = rows.slice(index, index + BATCH_SIZE);
    try {
      await dataApiRequest(`${table}?on_conflict=${onConflict}`, {
        method: 'POST',
        body: batch,
        prefer: 'resolution=merge-duplicates,return=minimal',
      });
    } catch (error) {
      const code = error instanceof CloudError ? error.code : undefined;
      // Migração 003 pendente: ignora a tabela de plano sem travar o sync.
      if (table === 'evolua_weekly_plans' && (code === 'PGRST205' || (error instanceof CloudError && error.status === 404))) continue;
      // Coluna animation_kind ainda não criada: reenvia o lote sem ela.
      if (table === 'evolua_exercises' && (code === 'PGRST204' || code === '42703')) {
        const stripped = batch.map(({ animation_kind: _ignored, ...rest }) => rest);
        await dataApiRequest(`${table}?on_conflict=${onConflict}`, {
          method: 'POST',
          body: stripped,
          prefer: 'resolution=merge-duplicates,return=minimal',
        });
        continue;
      }
      throw error;
    }
  }
}

// ---------------------------------------------------------------------------
// Social / Rankings (migração 002)
// ---------------------------------------------------------------------------

export async function fetchStatsDirectory(): Promise<Record<string, unknown>[]> {
  return dataApiRequest<Record<string, unknown>[]>(
    '/evolua_user_stats?select=*&limit=200&order=year_points.desc',
  );
}

export async function upsertMyStats(row: object): Promise<void> {
  await dataApiRequest('/evolua_user_stats?on_conflict=user_id', {
    method: 'POST',
    body: [row],
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function fetchMyProfile(userId: string): Promise<Record<string, unknown> | null> {
  const rows = await dataApiRequest<Record<string, unknown>[]>(
    `/evolua_profiles?select=user_id,username,display_name,avatar_color&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
  );
  return rows[0] ?? null;
}

export async function updateMySocialProfile(
  userId: string,
  input: { username: string; displayName: string; avatarColor: string },
): Promise<void> {
  await dataApiRequest('/evolua_profiles?on_conflict=user_id', {
    method: 'POST',
    body: [
      {
        user_id: userId,
        username: input.username.toLowerCase(),
        display_name: input.displayName,
        avatar_color: input.avatarColor,
      },
    ],
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function findUserByUsername(username: string): Promise<Record<string, unknown> | null> {
  const clean = username.trim().replace(/^@/, '');
  if (!clean) return null;
  const rows = await dataApiRequest<Record<string, unknown>[]>(
    `/evolua_user_stats?select=user_id,username,display_name,avatar_color&username=ilike.${encodeURIComponent(clean)}&limit=10`,
  );
  return rows[0] ?? null;
}

export async function fetchMyFollows(userId: string): Promise<string[]> {
  const rows = await dataApiRequest<Array<{ follower_id: string; followed_id: string }>>(
    `/evolua_follows?select=follower_id,followed_id&follower_id=eq.${encodeURIComponent(userId)}&limit=500`,
  );
  return rows.map((row) => row.followed_id);
}

export async function followUser(followerId: string, followedId: string): Promise<void> {
  await dataApiRequest('/evolua_follows', {
    method: 'POST',
    body: [{ follower_id: followerId, followed_id: followedId }],
    prefer: 'resolution=ignore-duplicates,return=minimal',
  });
}

export async function unfollowUser(followerId: string, followedId: string): Promise<void> {
  await dataApiRequest(
    `/evolua_follows?follower_id=eq.${encodeURIComponent(followerId)}&followed_id=eq.${encodeURIComponent(followedId)}`,
    { method: 'DELETE' },
  );
}
