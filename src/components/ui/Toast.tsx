import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { alpha, colors, radius, shadows } from '@/theme';
import { AppText } from './AppText';
import { Mci, type IconName } from './Icon';

type ToastTone = 'success' | 'info' | 'error';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const TONE_META: Record<ToastTone, { color: string; icon: IconName }> = {
  success: { color: colors.lime, icon: 'check-circle' },
  info: { color: colors.blue, icon: 'information-outline' },
  error: { color: colors.danger, icon: 'alert-circle-outline' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setToast({ id: Date.now(), message, tone });
      opacity.stopAnimation();
      translateY.stopAnimation();
      opacity.setValue(0);
      translateY.setValue(14);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(translateY, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
      timeoutRef.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: USE_NATIVE_DRIVER }).start(
          ({ finished }) => {
            if (finished) setToast(null);
          },
        );
      }, 2800);
    },
    [opacity, translateY],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);
  const meta = toast ? TONE_META[toast.tone] : TONE_META.success;

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.flex}>{children}</View>
      {toast ? (
        <View pointerEvents="none" style={[styles.overlay, { bottom: Math.max(insets.bottom, 12) + 88 }]}>
          <Animated.View
            testID="toast"
            style={[
              styles.toast,
              { opacity, transform: [{ translateY }], borderColor: alpha(meta.color, 0.32) },
            ]}
          >
            <Mci name={meta.icon} size={19} color={meta.color} />
            <AppText variant="bodySemibold" style={styles.text} numberOfLines={3}>
              {toast.message}
            </AppText>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast precisa estar dentro de <ToastProvider>.');
  return context;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 1000,
  },
  toast: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: '#202A24',
    ...shadows.floating,
  },
  text: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
});
