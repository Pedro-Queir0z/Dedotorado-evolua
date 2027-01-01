import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/ui/Toast';
import { AuthScreen } from '@/components/AuthScreen';
import { AuthProvider, useAuth } from '@/store/AuthProvider';
import { GymProvider, useGym } from '@/store/GymProvider';
import { SocialProvider } from '@/store/SocialProvider';
import { SyncProvider } from '@/store/SyncProvider';
import { UpdateProvider } from '@/store/useAppUpdate';
import { colors } from '@/theme';
import { registerServiceWorker } from '@/utils/pwa';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash pode não estar disponível (ex.: web); seguimos sem travar a inicialização.
});

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.lime,
    background: colors.bg,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.coral,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    ...MaterialCommunityIcons.font,
  });

  const fontsReady = fontsLoaded || Boolean(fontError);

  // Rede de segurança: nunca deixa o splash nativo travado se algo demorar.
  useEffect(() => {
    registerServiceWorker();
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsReady) {
    return <View style={{ flex: 1, backgroundColor: colors.bgDeep }} />;
  }

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <UpdateProvider>
          <AuthProvider>
            <AuthGate />
          </AuthProvider>
        </UpdateProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

function AuthGate() {
  const { status, cloudEnabled, localMode, dataKey } = useAuth();

  // A tela de login também precisa esconder o splash (o AppShell só monta depois do login).
  useEffect(() => {
    if (status !== 'loading') {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [status]);

  if (status === 'loading') {
    return <View style={{ flex: 1, backgroundColor: colors.bgDeep }} />;
  }

  if (status === 'local' && cloudEnabled && !localMode) {
    return <AuthScreen />;
  }

  return (
    <GymProvider key={dataKey} storageKey={dataKey}>
      <SyncProvider>
        <SocialProvider>
          <AppShell />
        </SocialProvider>
      </SyncProvider>
    </GymProvider>
  );
}

function AppShell() {
  const { hydrated } = useGym();

  useEffect(() => {
    if (hydrated) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [hydrated]);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.bgDeep }} />;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bgDeep },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="plano" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="grupo/[id]" />
        <Stack.Screen name="exercicio/[id]" />
        <Stack.Screen name="cardio/[modality]" />
        <Stack.Screen name="configuracoes" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="+not-found" />
      </Stack>
    </ThemeProvider>
  );
}
