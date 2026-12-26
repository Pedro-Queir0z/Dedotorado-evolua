import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { computeStreak, buildUserStatsRow, avatarColorForId, type StreakInfo } from '@/domain/social';
import {
  fetchMyFollows,
  fetchMyProfile,
  fetchStatsDirectory,
  findUserByUsername,
  followUser,
  unfollowUser,
  updateMySocialProfile,
  upsertMyStats,
} from '@/services/neon';
import { useAuth } from './AuthProvider';
import { useGym } from './GymProvider';

interface SocialContextValue {
  /** Estatísticas sociais estão disponíveis (migração 002 aplicada + conta online). */
  enabled: boolean;
  ready: boolean;
  loading: boolean;
  error: string | null;
  username: string | null;
  displayName: string | null;
  avatarColor: string;
  followedIds: string[];
  directory: Record<string, unknown>[];
  streak: StreakInfo;
  refresh: () => Promise<void>;
  saveUsername: (raw: string) => Promise<void>;
  toggleFollow: (targetUserId: string) => Promise<void>;
}

const SocialContext = createContext<SocialContextValue | null>(null);

const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

export function SocialProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const { data, hydrated } = useGym();
  const authenticated = status === 'authenticated' && Boolean(user);
  const userId = user?.id ?? null;

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [avatarColor, setAvatarColor] = useState('#D4F56A');
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [directory, setDirectory] = useState<Record<string, unknown>[]>([]);
  const profileRef = useRef({ username: null as string | null, displayName: null as string | null, avatarColor: '#D4F56A' });

  const streak = useMemo(() => computeStreak(data), [data]);

  const refresh = useCallback(async () => {
    if (!authenticated || !userId) {
      setReady(false);
      setDirectory([]);
      setFollowedIds([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [profile, stats, follows] = await Promise.all([
        fetchMyProfile(userId),
        fetchStatsDirectory(),
        fetchMyFollows(userId),
      ]);
      const nextUsername = typeof profile?.username === 'string' && profile.username ? profile.username : null;
      const nextDisplayName = typeof profile?.display_name === 'string' && profile.display_name ? profile.display_name : null;
      const nextColor =
        typeof profile?.avatar_color === 'string' && profile.avatar_color
          ? profile.avatar_color
          : avatarColorForId(userId);
      setUsername(nextUsername);
      setDisplayName(nextDisplayName);
      setAvatarColor(nextColor);
      profileRef.current = { username: nextUsername, displayName: nextDisplayName, avatarColor: nextColor };
      setDirectory(stats);
      setFollowedIds(follows);
      setReady(true);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '';
      if (/PGRST205|Could not find the table/i.test(message)) {
        setError('O recurso de rankings ainda não foi configurado no banco. Execute a migração 002 no Neon.');
      } else {
        setError('Não foi possível carregar os rankings agora. Tente novamente mais tarde.');
      }
      setReady(false);
    } finally {
      setLoading(false);
    }
  }, [authenticated, userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Publica as estatísticas locais (agregadas) sempre que os treinos mudam.
  useEffect(() => {
    if (!authenticated || !userId || !hydrated || !ready) return;
    const timer = setTimeout(() => {
      const row = buildUserStatsRow(userId, data, profileRef.current);
      void upsertMyStats(row).then(() => {
        void fetchStatsDirectory().then(setDirectory).catch(() => {});
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [authenticated, userId, hydrated, ready, data, username, displayName, avatarColor]);

  const saveUsername = useCallback(async (raw: string) => {
    if (!userId) throw new Error('Entre na sua conta para escolher um nome de usuário.');
    const clean = raw.trim().toLowerCase().replace(/^@/, '');
    if (!USERNAME_PATTERN.test(clean)) {
      throw new Error('Use de 3 a 20 caracteres: letras sem acento, números, ponto ou _.');
    }
    const found = await findUserByUsername(clean);
    if (found && found.user_id !== userId) {
      throw new Error('Esse nome de usuário já está em uso.');
    }
    const color = avatarColorForId(userId);
    const nextName = displayName || data.profile.name;
    await updateMySocialProfile(userId, { username: clean, displayName: nextName, avatarColor: color });
    setUsername(clean);
    setDisplayName(nextName);
    setAvatarColor(color);
    profileRef.current = { username: clean, displayName: nextName, avatarColor: color };
    await refresh();
  }, [userId, displayName, data.profile.name, refresh]);

  const toggleFollow = useCallback(async (targetUserId: string) => {
    if (!userId || targetUserId === userId) return;
    const isFollowing = followedIds.includes(targetUserId);
    if (isFollowing) await unfollowUser(userId, targetUserId);
    else await followUser(userId, targetUserId);
    setFollowedIds((current) =>
      isFollowing ? current.filter((id) => id !== targetUserId) : [...current, targetUserId],
    );
  }, [userId, followedIds]);

  const value = useMemo<SocialContextValue>(
    () => ({
      enabled: authenticated,
      ready,
      loading,
      error,
      username,
      displayName,
      avatarColor,
      followedIds,
      directory,
      streak,
      refresh,
      saveUsername,
      toggleFollow,
    }),
    [authenticated, ready, loading, error, username, displayName, avatarColor, followedIds, directory, streak, refresh, saveUsername, toggleFollow],
  );

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocial(): SocialContextValue {
  const context = useContext(SocialContext);
  if (!context) throw new Error('useSocial precisa estar dentro de <SocialProvider>.');
  return context;
}
