import { useMemo, useState, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLockup } from '@/components/BrandMark';
import { DetailHeader, Screen } from '@/components/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Mci, type IconName } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { WEEKLY_GOAL_OPTIONS } from '@/data/catalog';
import { useAuth } from '@/store/AuthProvider';
import { useGym } from '@/store/GymProvider';
import { useSocial } from '@/store/SocialProvider';
import { useSync } from '@/store/SyncProvider';
import { useAppUpdate } from '@/store/useAppUpdate';
import { INSTALLED_VERSION } from '@/services/updater';
import { colors } from '@/theme';
import { exportBackup } from '@/utils/backup';

type DialogKind = 'clear' | 'restore' | 'signout' | null;

export default function SettingsScreen() {
  const { data, updateProfile, clearHistory, restoreDemo } = useGym();
  const { user, cloudEnabled, localMode, enterCloudMode, signOut, markProfileNameCustomized } = useAuth();
  const { enabled: syncEnabled, phase, pendingCount, lastSyncedAt, lastError, syncNow } = useSync();
  const update = useAppUpdate();
  const social = useSocial();
  const [handleInput, setHandleInput] = useState(social.username ?? '');
  const [handleError, setHandleError] = useState<string | undefined>();

  useEffect(() => {
    if (social.username) setHandleInput(social.username);
  }, [social.username]);
  const { showToast } = useToast();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [nameInput, setNameInput] = useState(data.profile.name);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [dialog, setDialog] = useState<DialogKind>(null);

  const currentGoal = data.profile.weeklyGoal;
  const goalOptions = useMemo(() => {
    const set = new Set<number>([...WEEKLY_GOAL_OPTIONS, currentGoal]);
    return [...set].sort((a, b) => a - b);
  }, [currentGoal]);

  const trimmedName = nameInput.trim();
  const nameChanged = trimmedName !== data.profile.name;
  const canSaveName = trimmedName.length >= 2 && nameChanged;

  const strengthCount = data.strengthSessions.length;
  const cardioCount = data.cardioSessions.length;
  const totalSessions = strengthCount + cardioCount;

  const handleSaveName = async () => {
    if (trimmedName.length < 2) {
      setNameError('Digite pelo menos 2 letras para o seu nome.');
      return;
    }
    setNameError(undefined);
    updateProfile({ name: trimmedName });
    await markProfileNameCustomized();
    setNameInput(trimmedName);
    showToast('Nome atualizado.');
  };

  const handleSelectGoal = (value: number) => {
    if (value === currentGoal) return;
    updateProfile({ weeklyGoal: value });
    showToast(`Meta semanal: ${value} ${value === 1 ? 'dia' : 'dias'} por semana.`);
  };

  const handleConfirm = () => {
    const kind = dialog;
    if (!kind) return;
    if (kind === 'clear') {
      clearHistory();
      setDialog(null);
      showToast('Histórico limpo. Agora é com você!', 'info');
    } else {
      restoreDemo();
      setDialog(null);
      showToast('Dados de demonstração restaurados.');
    }
  };

  const handleExportBackup = async () => {
    try {
      await exportBackup(data, user?.email ?? 'Modo local');
      showToast('Backup JSON baixado.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Não foi possível exportar o backup.', 'error');
    }
  };

  const handleManualSync = async () => {
    await syncNow();
    showToast('Sincronização concluída.');
  };

  const handleSignOut = async () => {
    setDialog(null);
    await signOut();
    showToast('Você saiu da conta. Seus dados continuam salvos na nuvem.', 'info');
  };

  const handleSaveHandle = async () => {
    setHandleError(undefined);
    try {
      await social.saveUsername(handleInput);
      showToast('Nome de usuário atualizado.');
    } catch (error) {
      setHandleError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    }
  };

  const syncStatus = !cloudEnabled
    ? { label: 'Somente neste dispositivo', color: colors.textMuted, icon: 'cellphone-lock' as IconName }
    : !syncEnabled
      ? { label: 'Modo local (sem conta)', color: colors.textMuted, icon: 'cellphone-lock' as IconName }
      : phase === 'syncing'
        ? { label: 'Sincronizando...', color: colors.blue, icon: 'sync' as IconName }
        : phase === 'offline'
          ? { label: `Offline · ${pendingCount} pendente${pendingCount === 1 ? '' : 's'}`, color: colors.amber, icon: 'wifi-off' as IconName }
          : phase === 'error'
            ? { label: 'Erro ao sincronizar', color: colors.danger, icon: 'alert-circle-outline' as IconName }
            : pendingCount > 0
              ? { label: `${pendingCount} alteração${pendingCount === 1 ? '' : 'ões'} pendente${pendingCount === 1 ? '' : 's'}`, color: colors.amber, icon: 'cloud-upload-outline' as IconName }
              : { label: 'Sincronizado', color: colors.lime, icon: 'cloud-check-outline' as IconName };

  const isClear = dialog === 'clear';

  return (
    <Screen>
      <DetailHeader
        title="Configurações"
        eyebrow="Preferências"
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        testID="settings-scroll"
      >
        {/* Conta e sincronização */}
        <AppText variant="label" color={colors.lime} style={[styles.sectionLabel, { marginTop: 4 }]}>
          Conta e sincronização
        </AppText>
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={[styles.iconTile, { backgroundColor: colors.limeSoft, borderColor: colors.limeBorder }]}>
              <Mci name={syncStatus.icon as IconName} size={19} color={syncStatus.color} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="h3" testID="settings-sync-status" style={{ fontSize: 16 }}>
                {syncStatus.label}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
                {user ? user.email : 'Seus dados ficam salvos apenas neste aparelho'}
              </AppText>
            </View>
          </View>

          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11.5, lineHeight: 17, marginTop: 12 }}>
            {syncEnabled
              ? `Os treinos são salvos no aparelho primeiro e sincronizados em segundo plano.${lastSyncedAt ? ` Última sincronização: ${new Date(lastSyncedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : ''}${lastError && phase !== 'synced' ? ` ${lastError}` : ''}`
              : cloudEnabled
                ? 'Entre com e-mail e senha para acessar seus treinos também no computador e em outros aparelhos.'
                : 'Esta versão não tem login configurado: tudo fica local.'}
          </AppText>

          <View style={styles.accountActions}>
            {syncEnabled ? (
              <AppButton
                title="Sincronizar agora"
                icon="sync"
                variant="secondary"
                size="sm"
                onPress={handleManualSync}
                disabled={phase === 'syncing'}
                testID="settings-sync-now"
              />
            ) : cloudEnabled ? (
              <AppButton
                title={localMode ? 'Entrar ou criar conta' : 'Entrar'}
                icon="cloud-outline"
                size="sm"
                onPress={enterCloudMode}
                testID="settings-enter-cloud"
              />
            ) : null}

            <AppButton
              title="Exportar backup"
              icon="download-outline"
              variant="outline"
              size="sm"
              onPress={handleExportBackup}
              testID="settings-export-backup"
            />
          </View>

          {syncEnabled && social.ready ? (
            <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, gap: 8 }}>
              <AppText variant="label" color={colors.textSecondary} style={{ fontSize: 10 }}>
                Seu @usuario no Rank
              </AppText>
              <TextField
                testID="settings-username"
                placeholder="seu_usuario"
                value={handleInput}
                onChangeText={(value) => {
                  setHandleInput(value);
                  if (handleError) setHandleError(undefined);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                leftIcon="at"
                error={handleError}
              />
              <AppButton
                title="Salvar @usuario"
                icon="check"
                size="sm"
                variant="secondary"
                onPress={handleSaveHandle}
                disabled={handleInput.trim().toLowerCase().replace(/^@/, '') === social.username}
                testID="settings-save-username"
              />
            </View>
          ) : null}

          {syncEnabled ? (
            <AppButton
              title="Sair da conta"
              icon="logout"
              variant="danger"
              size="sm"
              fullWidth
              onPress={() => setDialog('signout')}
              testID="settings-sign-out"
              style={{ marginTop: 8 }}
            />
          ) : null}
        </View>

        {/* Perfil */}
        <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
          Perfil
        </AppText>
        <View style={styles.card}>
          <AppText variant="h3">Como podemos te chamar?</AppText>
          <AppText variant="caption" color={colors.textSecondary} style={styles.cardIntro}>
            Seu nome aparece na saudação da tela inicial.
          </AppText>
          <TextField
            value={nameInput}
            onChangeText={(value) => {
              setNameInput(value);
              if (nameError) setNameError(undefined);
            }}
            placeholder="Seu nome"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={30}
            returnKeyType="done"
            onSubmitEditing={handleSaveName}
            error={nameError}
            leftIcon="account-outline"
            containerStyle={{ marginTop: 14 }}
            testID="settings-name"
          />
          <View style={styles.nameActions}>
            <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, fontSize: 11.5 }}>
              {nameChanged ? 'Toque em salvar para confirmar a alteração.' : 'Nome salvo.'}
            </AppText>
            <AppButton
              title="Salvar nome"
              icon="check"
              size="sm"
              disabled={!canSaveName}
              onPress={handleSaveName}
              testID="save-name"
            />
          </View>
        </View>

        {/* Meta semanal */}
        <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
          Meta semanal
        </AppText>
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={[styles.iconTile, { backgroundColor: colors.limeSoft, borderColor: colors.limeBorder }]}>
              <Mci name="target" size={19} color={colors.lime} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="h3">Dias ativos por semana</AppText>
              <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                Musculação e cardio contam juntos para a meta.
              </AppText>
            </View>
          </View>
          <View style={styles.chipsWrap}>
            {goalOptions.map((option) => (
              <Chip
                key={option}
                label={`${option} ${option === 1 ? 'dia' : 'dias'}`}
                selected={currentGoal === option}
                accent={colors.lime}
                onPress={() => handleSelectGoal(option)}
                testID={`goal-${option}`}
              />
            ))}
          </View>
          <View style={styles.goalHint}>
            <Mci name="calendar-check-outline" size={14} color={colors.textMuted} />
            <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, fontSize: 11.5 }}>
              A semana vai de segunda a domingo. Cada dia com pelo menos um treino registrado conta uma vez.
            </AppText>
          </View>
        </View>

        {/* Dados e histórico */}
        <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
          Dados e histórico
        </AppText>
        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <AppText variant="numberMedium" style={{ fontSize: 17 }}>
                {strengthCount}
              </AppText>
              <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                treinos de força
              </AppText>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <AppText variant="numberMedium" style={{ fontSize: 17 }}>
                {cardioCount}
              </AppText>
              <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                cardios
              </AppText>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <AppText variant="numberMedium" style={{ fontSize: 17 }}>
                {data.exercises.length}
              </AppText>
              <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                exercícios
              </AppText>
            </View>
          </View>

          {data.isDemo ? (
            <View style={styles.demoNote}>
              <Mci name="flask-outline" size={15} color={colors.lime} />
              <AppText variant="caption" color={colors.textSecondary} style={{ flex: 1, fontSize: 11.5, lineHeight: 17 }}>
                Você está explorando dados de demonstração. Limpe o histórico quando quiser começar a registrar os
                seus próprios treinos.
              </AppText>
            </View>
          ) : null}

          <View style={styles.dataBlock}>
            <View style={styles.dataBlockHeader}>
              <View style={[styles.iconTile, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}>
                <Mci name="trash-can-outline" size={18} color={colors.danger} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="title">Limpar histórico</AppText>
                <AppText variant="caption" color={colors.textSecondary} style={styles.blockDescription}>
                  Apaga todos os treinos e cardios registrados, zerando gráficos e recordes. Seus exercícios
                  personalizados e perfil são mantidos.
                </AppText>
              </View>
            </View>
            <AppButton
              title="Limpar histórico"
              icon="trash-can-outline"
              variant="danger"
              size="sm"
              disabled={totalSessions === 0}
              onPress={() => setDialog('clear')}
              testID="clear-history"
            />
            {totalSessions === 0 ? (
              <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                Não há nada para limpar no momento.
              </AppText>
            ) : null}
          </View>

          <View style={styles.blockDivider} />

          <View style={styles.dataBlock}>
            <View style={styles.dataBlockHeader}>
              <View style={[styles.iconTile, { backgroundColor: colors.limeSoft, borderColor: colors.limeBorder }]}>
                <Mci name="restore" size={18} color={colors.lime} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="title">Restaurar demonstração</AppText>
                <AppText variant="caption" color={colors.textSecondary} style={styles.blockDescription}>
                  Substitui seus dados atuais por um histórico de exemplo de 6 semanas com treinos, cardios e
                  progressão de cargas.
                </AppText>
              </View>
            </View>
            <AppButton
              title="Restaurar demo"
              icon="restore"
              variant="secondary"
              size="sm"
              onPress={() => setDialog('restore')}
              testID="restore-demo"
            />
          </View>
        </View>

        {/* Atualizações */}
        <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
          Atualizações
        </AppText>
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={[styles.iconTile, { backgroundColor: 'rgba(107, 184, 255, 0.12)', borderColor: 'rgba(107, 184, 255, 0.30)' }]}>
              <Mci name="cloud-download-outline" size={19} color={colors.blue} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="h3" testID="installed-version" style={{ fontSize: 16 }}>
                Versão {INSTALLED_VERSION}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
                {update.enabled ? 'Atualização pelo GitHub Releases' : 'Atualizações não configuradas'}
              </AppText>
            </View>
          </View>

          {update.info ? (
            <View style={styles.demoNote}>
              <Mci name="package-up" size={15} color={colors.lime} />
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="captionMedium" color={colors.lime} style={{ fontSize: 12.5 }}>
                  {`Nova versão ${update.info.version} disponível`}
                  {update.info.sizeMb ? ` · ${update.info.sizeMb} MB` : ''}
                </AppText>
                {update.info.notes ? (
                  <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 11.5, lineHeight: 16 }}>
                    {update.info.notes}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}

          {update.error ? (
            <AppText variant="caption" color={colors.danger} style={{ marginTop: 10, fontSize: 11.5 }}>
              {update.error}
            </AppText>
          ) : null}

          {update.enabled ? (
            <View style={styles.accountActions}>
              <AppButton
                title={update.checking ? 'Verificando...' : 'Verificar atualização'}
                icon="refresh"
                variant="secondary"
                size="sm"
                disabled={update.checking}
                onPress={() => update.check(true)}
                testID="check-update"
              />
              {update.info ? (
                <AppButton
                  title={update.installing ? `Baixando ${update.progress}%` : `Instalar v${update.info.version}`}
                  icon="download-outline"
                  size="sm"
                  disabled={update.installing}
                  onPress={update.install}
                  testID="install-update"
                />
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Sobre */}
        <AppText variant="label" color={colors.lime} style={styles.sectionLabel}>
          Sobre o Evolua
        </AppText>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <BrandLockup size={34} />
            <View style={styles.versionPill}>
              <AppText variant="captionMedium" color={colors.textSecondary} style={{ fontSize: 11 }}>
                versão 1.0.0
              </AppText>
            </View>
          </View>
          <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 12, fontSize: 13, lineHeight: 19.5 }}>
            O Evolua foi feito para quem quer clareza na hora de treinar: registre suas séries, acompanhe cargas e
            veja a evolução da musculação e do cardio em um só lugar.
          </AppText>

          <View style={styles.aboutList}>
            <AboutRow
              icon="shield-lock-outline"
              title="Privacidade e seus dados"
              description="Sem conta, tudo fica só neste aparelho. Com conta, seus dados são sincronizados apenas para você e protegidos por login."
            />
            <AboutRow
              icon="database-outline"
              title="Funciona offline"
              description="Tudo é armazenado localmente, então você pode registrar treinos até sem internet."
            />
            <AboutRow
              icon="heart-pulse"
              title="Força e cardio juntos"
              description="Metas semanais, histórico e evolução para musculação e cardio no mesmo app."
            />
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={dialog === 'signout'}
        title="Sair da sua conta?"
        message="Os dados desta conta serão removidos deste aparelho, mas continuam salvos na nuvem e voltam quando você entrar novamente."
        confirmLabel="Sair da conta"
        cancelLabel="Cancelar"
        destructive={false}
        icon="logout"
        onConfirm={handleSignOut}
        onCancel={() => setDialog(null)}
      />

      <ConfirmDialog
        visible={dialog !== null && dialog !== 'signout'}
        title={isClear ? 'Limpar todo o histórico?' : 'Restaurar dados de demonstração?'}
        message={
          isClear
            ? `Isso apaga ${strengthCount} ${strengthCount === 1 ? 'treino' : 'treinos'} de musculação e ${cardioCount} ${cardioCount === 1 ? 'registro' : 'registros'} de cardio. Gráficos, recordes e o progresso da semana voltam ao zero. Seus exercícios e perfil permanecem. Não dá para desfazer.`
            : 'Seus treinos, cardios e exercícios personalizados atuais serão substituídos por um histórico de exemplo de 6 semanas, com o catálogo padrão de exercícios. Nome e meta semanal são mantidos. Não dá para desfazer.'
        }
        confirmLabel={isClear ? 'Limpar histórico' : 'Restaurar demo'}
        cancelLabel="Cancelar"
        destructive={isClear}
        icon={isClear ? 'trash-can-outline' : 'restore'}
        onConfirm={handleConfirm}
        onCancel={() => setDialog(null)}
      />
    </Screen>
  );
}

function AboutRow({
  icon,
  title,
  description,
}: {
  icon: IconName;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.aboutRow}>
      <View style={[styles.iconTile, { backgroundColor: colors.surfaceHigh, borderColor: colors.borderLight }]}>
        <Mci name={icon} size={17} color={colors.textSecondary} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="bodySemibold" style={{ fontSize: 13.5 }}>
          {title}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11.5, lineHeight: 16, marginTop: 1 }}>
          {description}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  sectionLabel: {
    fontSize: 10,
    marginTop: 18,
    marginBottom: 9,
    marginLeft: 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  cardIntro: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 18,
  },
  nameActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 15,
  },
  goalHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  demoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(212, 245, 106, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(212, 245, 106, 0.16)',
  },
  dataBlock: {
    marginTop: 14,
    gap: 11,
  },
  dataBlockHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  blockDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17.5,
  },
  blockDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 16,
  },
  accountActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  versionPill: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  aboutList: {
    marginTop: 15,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 13,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
});
