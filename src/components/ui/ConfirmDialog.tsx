import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { alpha, colors, radius, shadows } from '@/theme';
import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { Mci, type IconName } from './Icon';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  icon?: IconName;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Diálogo de confirmação para ações destrutivas ou irreversíveis. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  icon,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const accent = destructive ? colors.danger : colors.lime;
  const iconName: IconName = icon ?? (destructive ? 'alert-circle-outline' : 'information-outline');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Fechar diálogo" />
        <View style={styles.card} accessibilityViewIsModal testID="confirm-dialog">
          <View style={[styles.iconWrap, { backgroundColor: alpha(accent, 0.13), borderColor: alpha(accent, 0.28) }]}>
            <Mci name={iconName} size={26} color={accent} />
          </View>
          <AppText variant="h3" align="center">
            {title}
          </AppText>
          <AppText variant="body" color={colors.textSecondary} align="center" style={styles.message}>
            {message}
          </AppText>
          <View style={styles.actions}>
            <AppButton title={cancelLabel} variant="secondary" onPress={onCancel} style={styles.button} testID="confirm-cancel" />
            <AppButton
              title={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              onPress={onConfirm}
              style={styles.button}
              testID="confirm-ok"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 370,
    alignItems: 'center',
    backgroundColor: '#131A16',
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    gap: 8,
    ...shadows.floating,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  message: {
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    alignSelf: 'stretch',
  },
  button: {
    flex: 1,
    paddingHorizontal: 10,
  },
});
