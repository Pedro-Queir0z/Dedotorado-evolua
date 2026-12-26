import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { alpha, colors, layout } from '@/theme';
import { AppButton, IconButton } from './ui/AppButton';
import { AppText } from './ui/AppText';

export interface ScreenProps {
  children: ReactNode;
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
  glow?: string | null;
  glowOpacity?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Estrutura base das telas: fundo escuro, brilho suave no topo e coluna
 * centralizada com largura máxima (importante para a versão web).
 */
export function Screen({ children, edges = ['top'], glow = colors.lime, glowOpacity = 0.08, style }: ScreenProps) {
  return (
    <View style={styles.outer}>
      <View style={styles.column}>
        {glow ? (
          <LinearGradient
            pointerEvents="none"
            colors={[alpha(glow, glowOpacity), alpha(glow, 0.025), alpha(glow, 0)]}
            locations={[0, 0.45, 1]}
            style={styles.glow}
          />
        ) : null}
        <SafeAreaView edges={edges} style={[styles.safe, style]}>
          {children}
        </SafeAreaView>
      </View>
    </View>
  );
}

/** Espaço inferior para o conteúdo não ficar atrás da barra de abas flutuante. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return layout.tabBarSpace + insets.bottom;
}

export interface DetailHeaderProps {
  title?: string;
  eyebrow?: string;
  onBack?: () => void;
  right?: ReactNode;
  accent?: string;
}

export function DetailHeader({ title, eyebrow, onBack, right, accent = colors.lime }: DetailHeaderProps) {
  const router = useRouter();
  const handleBack = onBack ?? (() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  });

  return (
    <View style={styles.header}>
      <IconButton icon="arrow-left" onPress={handleBack} accessibilityLabel="Voltar" size={42} testID="back-button" />
      <View style={{ flex: 1, minWidth: 0 }}>
        {eyebrow ? (
          <AppText variant="label" color={accent} numberOfLines={1} style={{ fontSize: 10 }}>
            {eyebrow}
          </AppText>
        ) : null}
        {title ? (
          <AppText variant="h3" numberOfLines={1} style={{ marginTop: eyebrow ? 2 : 0 }}>
            {title}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({ title, subtitle, actionLabel, onAction, style }: SectionHeaderProps) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <AppText variant="h3">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} variant="ghost" size="sm" iconRight="chevron-right" style={styles.sectionAction} />
      ) : null}
    </View>
  );
}

/** Cabeçalho padrão das abas: marca à esquerda e ação opcional à direita. */
export function TabTopBar({ right }: { right?: ReactNode }) {
  return <View style={styles.topBar}>{right}</View>;
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: colors.bgDeep,
    alignItems: 'center',
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: layout.maxWidth,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 330,
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 10,
    paddingBottom: 10,
    minHeight: 62,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionAction: {
    height: 32,
    paddingHorizontal: 6,
    marginRight: -6,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingTop: 10,
    paddingBottom: 6,
    minHeight: 54,
  },
});
