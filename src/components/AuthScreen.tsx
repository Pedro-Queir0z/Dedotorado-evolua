import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/BrandMark';
import { Screen } from '@/components/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/store/AuthProvider';
import { colors } from '@/theme';

/** Tela de entrada/cadastro exibida quando o app tem sincronização online habilitada. */
export function AuthScreen() {
  const { signIn, signUp, continueLocal } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') await signUp(cleanEmail, password, name.trim() || undefined);
      else await signIn(cleanEmail, password);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Não foi possível entrar. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setError(null);
    setMode((current) => (current === 'login' ? 'signup' : 'login'));
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <BrandLockup size={44} />
          </View>

          <AppText variant="h1" style={styles.title}>
            {mode === 'login' ? 'Bem-vindo de volta.' : 'Crie sua conta.'}
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
            {mode === 'login'
              ? 'Entre para sincronizar seus treinos entre o celular e o computador.'
              : 'Seus treinos e cardios ficam salvos na sua conta e acompanham você em qualquer dispositivo.'}
          </AppText>

          <Card style={styles.card}>
            {mode === 'signup' ? (
              <TextField
                testID="auth-name"
                label="NOME"
                placeholder="Como quer ser chamado"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                leftIcon="account-outline"
              />
            ) : null}

            <TextField
              testID="auth-email"
              label="E-MAIL"
              placeholder="voce@exemplo.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              leftIcon="email-outline"
            />

            <TextField
              testID="auth-password"
              label="SENHA"
              placeholder="Mínimo de 8 caracteres"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType={mode === 'signup' ? 'newPassword' : 'password'}
              leftIcon="lock-outline"
            />

            <AppButton
              title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              variant="ghost"
              size="sm"
              onPress={() => setShowPassword((visible) => !visible)}
              style={styles.showPassword}
            />

            {error ? (
              <AppText testID="auth-error" variant="captionMedium" color={colors.danger} style={styles.error}>
                {error}
              </AppText>
            ) : null}

            <AppButton
              testID="auth-submit"
              title={mode === 'login' ? 'Entrar' : 'Criar conta'}
              onPress={submit}
              disabled={busy}
              fullWidth
              size="lg"
              icon={mode === 'login' ? 'login' : 'account-plus-outline'}
            />
          </Card>

          <AppButton
            testID="auth-switch-mode"
            title={mode === 'login' ? 'Ainda não tem conta? Criar conta' : 'Já tem conta? Entrar'}
            variant="ghost"
            size="sm"
            onPress={switchMode}
            style={styles.switchButton}
          />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <AppText variant="caption" color={colors.textMuted}>ou</AppText>
            <View style={styles.dividerLine} />
          </View>

          <AppButton
            testID="auth-continue-local"
            title="Usar sem conta (só neste dispositivo)"
            variant="outline"
            size="md"
            fullWidth
            icon="cellphone-lock"
            onPress={continueLocal}
          />
          <AppText variant="caption" color={colors.textMuted} style={styles.footnote}>
            No modo local seus dados ficam apenas no aparelho, sem sincronização.
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 46,
    paddingBottom: 40,
    gap: 14,
  },
  brand: {
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 30,
  },
  subtitle: {
    lineHeight: 21,
    marginBottom: 6,
  },
  card: {
    gap: 14,
    padding: 20,
  },
  showPassword: {
    alignSelf: 'flex-start',
    marginTop: -8,
    paddingHorizontal: 0,
  },
  error: {
    lineHeight: 18,
  },
  switchButton: {
    alignSelf: 'center',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  footnote: {
    textAlign: 'center',
    lineHeight: 18,
  },
});
