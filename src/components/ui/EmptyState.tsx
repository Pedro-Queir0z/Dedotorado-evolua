import { StyleSheet, View } from 'react-native';

import { alpha, colors } from '@/theme';
import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { Mci, type IconName } from './Icon';

export interface EmptyStateProps {
  icon?: IconName;
  accent?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  testID?: string;
}

export function EmptyState({
  icon = 'information-outline',
  accent = colors.lime,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
  testID,
}: EmptyStateProps) {
  return (
    <View style={[styles.wrapper, compact ? styles.compact : null]} testID={testID}>
      <View style={[styles.iconWrap, { backgroundColor: alpha(accent, 0.12), borderColor: alpha(accent, 0.24) }]}>
        <Mci name={icon} size={compact ? 22 : 26} color={accent} />
      </View>
      <AppText variant={compact ? 'title' : 'h3'} style={styles.title}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" color={colors.textSecondary} style={styles.description}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} size="sm" style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 22,
  },
  compact: {
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 310,
  },
  action: {
    marginTop: 16,
  },
});
