import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BrandLockup } from '@/components/BrandMark';
import { Screen, TabTopBar, useTabBarSpace } from '@/components/Screen';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Mci } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import {
  buildRanking,
  computePeriodStats,
  type RankEntry,
  type RankingPeriod,
} from '@/domain/social';
import { formatInteger } from '@/domain/format';
import { findUserByUsername } from '@/services/neon';
import { useAuth } from '@/store/AuthProvider';
import { useGym } from '@/store/GymProvider';
import { useSocial } from '@/store/SocialProvider';
import { alpha, colors, radius } from '@/theme';

const PERIODS: Array<{ label: string; value: RankingPeriod }> = [
  { label: 'Dia', value: 'day' },
  { label: 'Semana', value: 'week' },
  { label: 'Mês', value: 'month' },
  { label: 'Ano', value: 'year' },
];

const PERIOD_LABEL: Record<RankingPeriod, string> = {
  day: 'de hoje',
  week: 'da semana',
  month: 'do mês',
  year: 'do ano',
};

export default function RankScreen() {
  const { data } = useGym();
  const { status, user } = useAuth();
  const myUserId = user?.id ?? null;
  const social = useSocial();
  const { showToast } = useToast();
  const router = useRouter();
  const tabSpace = useTabBarSpace();

  const [period, setPeriod] = useState<RankingPeriod>('week');
  const [scope, setScope] = useState<'all' | 'following'>('all');
  const [usernameInput, setUsernameInput] = useState('');
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<RankEntry | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);

  const myStats = useMemo(() => computePeriodStats(data, period), [data, period]);
  const ranking = useMemo(() => {
    const all = buildRanking(social.directory, period);
    if (scope === 'all') return all;
    return all.filter((entry) => entry.userId === myUserId || social.followedIds.includes(entry.userId));
  }, [social.directory, social.followedIds, period, scope, myUserId]);

  const me = useMemo(
    () => ranking.find((entry) => entry.userId === myUserId) ?? buildRanking(social.directory, period).find((entry) => entry.userId === myUserId) ?? null,
    [ranking, social.directory, period, myUserId],
  );

  const compareTarget = useMemo(() => {
    if (compareId) return ranking.find((entry) => entry.userId === compareId) ?? searchResult;
    return ranking.find((entry) => entry.userId !== me?.userId) ?? searchResult;
  }, [compareId, ranking, searchResult, me]);

  const handleSaveUsername = async () => {
    setUsernameError(undefined);
    setSavingUsername(true);
    try {
      await social.saveUsername(usernameInput);
      showToast('Nome de usuário salvo!');
    } catch (error) {
      setUsernameError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    } finally {
      setSavingUsername(false);
    }
  };

  const handleSearch = async () => {
    setSearchResult(null);
    const clean = search.trim().replace(/^@/, '');
    if (clean.length < 3) {
      showToast('Digite pelo menos 3 caracteres.', 'info');
      return;
    }
    setSearching(true);
    try {
      const row = await findUserByUsername(clean);
      if (!row) showToast('Nenhum usuário encontrado.', 'info');
      else setSearchResult(buildRanking([row], period)[0] ?? null);
    } catch {
      showToast('Não foi possível buscar agora.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const streak = social.streak;
  const flameActive = streak.current > 0;

  return (
    <Screen glow={colors.coral} glowOpacity={0.09}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabSpace + 12 }]}
        showsVerticalScrollIndicator={false}
        testID="rank-scroll"
      >
        <TabTopBar right={<BrandLockup size={30} showWordmark={false} />} />

        <AppText variant="h1" style={styles.title}>
          Rank e sequência.
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
          Acompanhe seu foguinho, compare progresso e dispute com quem você segue.
        </AppText>

        {/* Foguinho */}
        <View style={[styles.streakCard, !flameActive ? styles.streakCardCold : null]} testID="streak-card">
          <View style={styles.flameWrap}>
            <Mci name={flameActive ? 'fire' : 'fire-off'} size={32} color={flameActive ? colors.coral : colors.textMuted} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="number" style={{ fontSize: 30, color: flameActive ? colors.coral : colors.text }} testID="streak-current">
              {streak.current} {streak.current === 1 ? 'dia' : 'dias'}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              {streak.current > 0
                ? streak.trainedToday
                  ? 'Sequência ativa · treino de hoje feito!'
                  : 'Treine hoje para não perder o foguinho'
                : 'Registre um treino para começar sua sequência'}
            </AppText>
          </View>
          <View style={styles.streakBest}>
            <Mci name="trophy-outline" size={14} color={colors.amber} />
            <AppText variant="captionMedium" color={colors.textSecondary} style={{ fontSize: 11 }}>
              {`Melhor: ${streak.longest}`}
            </AppText>
          </View>
        </View>

        {/* Período */}
        <SegmentedControl
          options={PERIODS}
          value={period}
          onChange={(value) => setPeriod(value as RankingPeriod)}
          testID="rank-period"
          style={{ marginTop: 18 }}
        />

        <View style={styles.mySummary}>
          <SummaryTile label="Pontos" value={formatInteger(myStats.points)} accent={colors.lime} />
          <SummaryTile label="Volume" value={`${formatInteger(myStats.volumeKg)} kg`} />
          <SummaryTile label="Cardio" value={`${myStats.cardioMinutes} min`} />
          <SummaryTile label="Dias" value={`${myStats.activeDays}`} />
        </View>
        <AppText variant="caption" color={colors.textMuted} style={styles.pointsHint}>
          {`Pontos ${PERIOD_LABEL[period]} = dias ativos × 20 + volume ÷ 100 + minutos de cardio.`}
        </AppText>

        {status !== 'authenticated' ? (
          <View style={styles.infoCard}>
            <Mci name="account-group-outline" size={22} color={colors.lime} />
            <AppText variant="h3" style={{ marginTop: 8 }}>
              Entre para ver o ranking
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ lineHeight: 18, marginTop: 4 }}>
              Seu foguinho e seus pontos funcionam offline. Com uma conta você pode escolher um @usuario, seguir
              amigos e comparar o progresso no ranking.
            </AppText>
            <AppButton
              title="Entrar ou criar conta"
              icon="login"
              onPress={() => router.push('/configuracoes')}
              style={{ marginTop: 14 }}
              testID="rank-go-login"
            />
          </View>
        ) : !social.ready ? (
          <View style={styles.infoCard}>
            <Mci name="database-outline" size={22} color={colors.amber} />
            <AppText variant="h3" style={{ marginTop: 8 }}>
              {social.loading ? 'Carregando rankings...' : 'Rankings ainda não configurados'}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ lineHeight: 18, marginTop: 4 }}>
              {social.error || 'Aguarde um instante e tente novamente.'}
            </AppText>
            <AppButton
              title="Tentar novamente"
              variant="secondary"
              size="sm"
              onPress={social.refresh}
              style={{ marginTop: 12 }}
              testID="rank-retry"
            />
          </View>
        ) : (
          <>
            {/* Nome de usuário */}
            {!social.username ? (
              <View style={styles.infoCard}>
                <AppText variant="h3">Escolha seu @usuario</AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 4, lineHeight: 17 }}>
                  É assim que as pessoas vão te encontrar e aparecer no ranking.
                </AppText>
                <TextField
                  testID="rank-username"
                  label="NOME DE USUÁRIO"
                  placeholder="ex.: pedro_treinos"
                  value={usernameInput}
                  onChangeText={(value) => {
                    setUsernameInput(value);
                    if (usernameError) setUsernameError(undefined);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  leftIcon="at"
                  error={usernameError}
                  containerStyle={{ marginTop: 12 }}
                />
                <AppButton
                  title={savingUsername ? 'Salvando...' : 'Salvar @usuario'}
                  onPress={handleSaveUsername}
                  disabled={savingUsername}
                  fullWidth
                  style={{ marginTop: 12 }}
                  testID="rank-save-username"
                />
              </View>
            ) : null}

            {/* Busca de usuários */}
            <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
              Encontrar pessoas
            </AppText>
            <View style={styles.searchRow}>
              <TextField
                testID="rank-search"
                placeholder="Buscar por @usuario"
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
                autoCorrect={false}
                leftIcon="magnify"
                containerStyle={{ flex: 1 }}
              />
              <IconButton
                icon="magnify"
                variant="lime"
                size={52}
                accessibilityLabel="Buscar usuário"
                onPress={handleSearch}
                testID="rank-search-btn"
                disabled={searching}
              />
            </View>

            {searchResult ? (
              <View style={styles.searchResult}>
                <Avatar initial={searchResult.username.charAt(0).toUpperCase()} color={searchResult.avatarColor} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="bodySemibold" numberOfLines={1}>{`@${searchResult.username}`}</AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {`${searchResult.points} pts · ${searchResult.currentStreak} dias de sequência`}
                  </AppText>
                </View>
                <AppButton
                  title={social.followedIds.includes(searchResult.userId) ? 'Seguindo' : 'Seguir'}
                  variant={social.followedIds.includes(searchResult.userId) ? 'secondary' : 'primary'}
                  size="sm"
                  onPress={() => social.toggleFollow(searchResult.userId)}
                  disabled={searchResult.userId === myUserId}
                  testID="rank-search-follow"
                />
              </View>
            ) : null}

            {/* Ranking */}
            <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
              Ranking {PERIOD_LABEL[period]}
            </AppText>
            <SegmentedControl
              options={[
                { label: 'Todos', value: 'all' },
                { label: 'Seguidos', value: 'following' },
              ]}
              value={scope}
              onChange={(value) => setScope(value as 'all' | 'following')}
              testID="rank-scope"
            />

            <View style={styles.rankList}>
              {ranking.length === 0 ? (
                <AppText variant="caption" color={colors.textMuted} style={{ paddingVertical: 18, textAlign: 'center' }}>
                  Nenhum usuário neste filtro ainda.
                </AppText>
              ) : (
                ranking.slice(0, 25).map((entry) => {
                  const isMe = entry.userId === myUserId;
                  const isFollowing = social.followedIds.includes(entry.userId);
                  return (
                    <View
                      key={entry.userId}
                      style={[styles.rankRow, isMe ? styles.rankRowMe : null]}
                      testID={`rank-entry-${entry.username}`}
                    >
                      <AppText
                        variant="number"
                        style={[styles.rankPosition, entry.position <= 3 ? styles.rankPositionTop : null]}
                      >
                        {entry.position}
                      </AppText>
                      <Avatar initial={entry.username.charAt(0).toUpperCase()} color={entry.avatarColor} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <AppText variant="bodySemibold" numberOfLines={1}>
                          {`@${entry.username}`}{isMe ? ' (você)' : ''}
                        </AppText>
                        <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                          {`${formatInteger(entry.volumeKg)} kg · ${entry.cardioMinutes} min · ${entry.activeDays} dias`}
                        </AppText>
                      </View>
                      <AppText variant="numberMedium" style={{ fontSize: 16, color: colors.lime }}>
                        {formatInteger(entry.points)}
                      </AppText>
                      {!isMe ? (
                        <IconButton
                          icon={isFollowing ? 'account-check' : 'account-plus-outline'}
                          variant={isFollowing ? 'lime' : 'surface'}
                          size={34}
                          iconSize={16}
                          accessibilityLabel={isFollowing ? 'Deixar de seguir' : 'Seguir'}
                          onPress={() => social.toggleFollow(entry.userId)}
                          testID={`rank-follow-${entry.username}`}
                        />
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>

            {/* Comparação */}
            {compareTarget ? (
              <CompareCard
                me={me}
                myPoints={myStats.points}
                myVolume={myStats.volumeKg}
                myCardio={myStats.cardioMinutes}
                myDays={myStats.activeDays}
                myStreak={streak.current}
                other={compareTarget}
                periodLabel={PERIOD_LABEL[period]}
              />
            ) : null}
          </>
        )}

        <AppText variant="caption" color={colors.textMuted} style={styles.privacyNote}>
          Seus treinos e séries continuam privados. No ranking aparecem apenas @usuario, pontos e sequência.
        </AppText>
      </ScrollView>
    </Screen>
  );
}

function Avatar({ initial, color }: { initial: string; color: string }) {
  return (
    <View style={[styles.avatar, { backgroundColor: alpha(color, 0.18), borderColor: alpha(color, 0.45) }]}>
      <AppText variant="h3" style={{ fontSize: 15, color }}>
        {initial || '?'}
      </AppText>
    </View>
  );
}

function SummaryTile({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <View style={styles.summaryTile}>
      <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
        {label}
      </AppText>
      <AppText variant="numberMedium" numberOfLines={1} style={{ fontSize: 14, color: accent ?? colors.text, marginTop: 2 }}>
        {value}
      </AppText>
    </View>
  );
}

function CompareCard({
  me,
  myPoints,
  myVolume,
  myCardio,
  myDays,
  myStreak,
  other,
  periodLabel,
}: {
  me: RankEntry | null;
  myPoints: number;
  myVolume: number;
  myCardio: number;
  myDays: number;
  myStreak: number;
  other: RankEntry;
  periodLabel: string;
}) {
  const rows = [
    { label: 'Pontos', a: myPoints, b: other.points },
    { label: 'Volume (kg)', a: myVolume, b: other.volumeKg },
    { label: 'Cardio (min)', a: myCardio, b: other.cardioMinutes },
    { label: 'Dias ativos', a: myDays, b: other.activeDays },
    { label: 'Foguinho', a: myStreak, b: other.currentStreak },
  ];
  return (
    <View style={styles.compareCard} testID="rank-compare">
      <AppText variant="label" color={colors.blue} style={{ fontSize: 10 }}>
        {`Comparação ${periodLabel}`}
      </AppText>
      <View style={styles.compareHeader}>
        <AppText variant="bodySemibold" numberOfLines={1} style={{ flex: 1 }}>
          {`Você${me?.username ? ` (@${me.username})` : ''}`}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>vs</AppText>
        <AppText variant="bodySemibold" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>
          {`@${other.username}`}
        </AppText>
      </View>
      {rows.map((row) => {
        const max = Math.max(row.a, row.b, 1);
        return (
          <View key={row.label} style={styles.compareRow}>
            <View style={styles.compareBarSide}>
              <View style={[styles.compareBar, styles.compareBarMe, { width: `${(row.a / max) * 100}%` }]} />
              <AppText variant="captionMedium" style={{ fontSize: 11 }}>{formatInteger(row.a)}</AppText>
            </View>
            <AppText variant="caption" color={colors.textMuted} style={{ width: 82, textAlign: 'center', fontSize: 10.5 }}>
              {row.label}
            </AppText>
            <View style={[styles.compareBarSide, styles.compareBarSideRight]}>
              <AppText variant="captionMedium" style={{ fontSize: 11 }}>{formatInteger(row.b)}</AppText>
              <View style={[styles.compareBar, styles.compareBarOther, { width: `${(row.b / max) * 100}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  title: { fontSize: 28, marginTop: 4 },
  subtitle: { lineHeight: 20 },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.coralSoft,
    borderWidth: 1,
    borderColor: colors.coralBorder,
  },
  streakCardCold: { backgroundColor: colors.surface, borderColor: colors.border },
  flameWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 138, 91, 0.16)',
  },
  streakBest: { alignItems: 'center', gap: 3 },
  mySummary: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  summaryTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  pointsHint: { fontSize: 11.5, lineHeight: 16, marginTop: -4 },
  sectionLabel: { fontSize: 10, marginTop: 10, marginLeft: 2 },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginTop: 8,
  },
  searchRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 10,
  },
  rankList: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rankRowMe: { backgroundColor: colors.limeSoft },
  rankPosition: { width: 20, textAlign: 'center', fontSize: 14, color: colors.textMuted },
  rankPositionTop: { color: colors.amber },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 12,
    gap: 10,
  },
  compareHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  compareBarSide: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end' },
  compareBarSideRight: { justifyContent: 'flex-start' },
  compareBar: { height: 7, borderRadius: 999, maxWidth: '70%' },
  compareBarMe: { backgroundColor: colors.lime },
  compareBarOther: { backgroundColor: colors.blue },
  privacyNote: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 8 },
});

