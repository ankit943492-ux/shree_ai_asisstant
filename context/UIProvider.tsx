import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react-native';
import { useApp } from './AppContext';
import { ThemeColors, darkColors, lightColors } from '@/constants/theme';

interface ThemeValue {
  colors: ThemeColors;
  isDark: boolean;
  mode: 'dark' | 'light';
}

interface ToastOptions {
  tone?: 'info' | 'success' | 'error';
  duration?: number;
}

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface UIContextValue {
  showToast: (message: string, options?: ToastOptions) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ThemeContext = createContext<ThemeValue>({ colors: darkColors, isDark: true, mode: 'dark' });
const UIContext = createContext<UIContextValue | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useApp();
  const mode = settings.theme;
  const colors = mode === 'dark' ? darkColors : lightColors;
  const insets = useSafeAreaInsets();

  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'error' } | null>(
    null,
  );
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastY = useRef(new Animated.Value(-20)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, options?: ToastOptions) => {
      setToast({ message, tone: options?.tone || 'info' });
      toastOpacity.setValue(0);
      toastY.setValue(-20);
      Animated.parallel([
        Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(toastY, { toValue: 0, useNativeDriver: true, friction: 8 }),
      ]).start();
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(toastOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
          Animated.timing(toastY, { toValue: -20, duration: 220, useNativeDriver: true }),
        ]).start(() => setToast(null));
      }, options?.duration ?? 2600);
    },
    [toastOpacity, toastY],
  );

  const [confirmState, setConfirmState] = useState<
    (ConfirmOptions & { resolve: (value: boolean) => void }) | null
  >(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const closeConfirm = useCallback(
    (value: boolean) => {
      confirmState?.resolve(value);
      setConfirmState(null);
    },
    [confirmState],
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const uiValue = useMemo<UIContextValue>(() => ({ showToast, confirm }), [showToast, confirm]);
  const themeValue = useMemo<ThemeValue>(() => ({ colors, isDark: mode === 'dark', mode }), [colors, mode]);

  const toneColor =
    toast?.tone === 'success' ? colors.success : toast?.tone === 'error' ? colors.danger : colors.primary;

  return (
    <ThemeContext.Provider value={themeValue}>
      <UIContext.Provider value={uiValue}>
        {children}

        {toast ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.toastWrap,
              {
                top: insets.top + 10,
                opacity: toastOpacity,
                transform: [{ translateY: toastY }],
                backgroundColor: colors.surfaceRaised,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 size={18} color={toneColor} />
            ) : toast.tone === 'error' ? (
              <AlertTriangle size={18} color={toneColor} />
            ) : (
              <Info size={18} color={toneColor} />
            )}
            <Text style={[styles.toastText, { color: colors.text }]} numberOfLines={3}>
              {toast.message}
            </Text>
          </Animated.View>
        ) : null}

        <Modal
          visible={!!confirmState}
          transparent
          animationType="fade"
          onRequestClose={() => closeConfirm(false)}
        >
          <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
            <View
              style={[
                styles.confirmCard,
                { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.confirmIcon,
                  { backgroundColor: confirmState?.destructive ? colors.dangerSoft : colors.primarySoft },
                ]}
              >
                <ShieldAlert
                  size={24}
                  color={confirmState?.destructive ? colors.danger : colors.primary}
                />
              </View>
              <Text style={[styles.confirmTitle, { color: colors.text }]}>
                {confirmState?.title}
              </Text>
              {confirmState?.message ? (
                <Text style={[styles.confirmMessage, { color: colors.textMuted }]}>
                  {confirmState.message}
                </Text>
              ) : null}
              <View style={styles.confirmActions}>
                <Pressable
                  onPress={() => closeConfirm(false)}
                  style={[styles.confirmBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                >
                  <Text style={[styles.confirmBtnText, { color: colors.text }]}>
                    {confirmState?.cancelLabel || 'Cancel'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => closeConfirm(true)}
                  style={[
                    styles.confirmBtn,
                    {
                      backgroundColor: confirmState?.destructive ? colors.danger : colors.primary,
                      borderColor: 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.confirmBtnText,
                      { color: confirmState?.destructive ? '#fff' : colors.onPrimary },
                    ]}
                  >
                    {confirmState?.confirmLabel || 'Confirm'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </UIContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside UIProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  toastText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 26,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  confirmIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  confirmMessage: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 8,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
