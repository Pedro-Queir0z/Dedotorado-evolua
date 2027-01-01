import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme';

interface Props {
  children: ReactNode;
  onError?: (message: string) => void;
}

interface State {
  message: string | null;
}

/** Garante que uma falha na animação nunca derrube o aplicativo. */
export class AnimationBoundary extends Component<Props, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: Error): State {
    return { message: error.message || 'Erro desconhecido na animação.' };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    this.props.onError?.(error.message || 'Erro desconhecido na animação.');
  }

  render() {
    if (this.state.message) {
      return (
        <View style={styles.fallback} testID="animation-error">
          <AppText variant="bodySemibold" style={{ fontSize: 14 }}>
            Animação indisponível neste aparelho
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 6, fontSize: 11.5 }}>
            O passo a passo abaixo continua disponível. Detalhe técnico: {this.state.message}
          </AppText>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  fallback: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
});
