import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/context/UIProvider';
import { radii, spacing } from '@/constants/theme';

export function GlowBackground() {
  const { colors } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[colors.bg, colors.bgSecondary, colors.bg]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.blob,
          { backgroundColor: colors.primary, top: -130, right: -90, opacity: 0.16 },
        ]}
      />
      <View
        style={[
          styles.blob,
          { backgroundColor: colors.primaryDeep, top: 240, left: -140, opacity: 0.1 },
        ]}
      />
      <View
        style={[
          styles.blob,
          { backgroundColor: colors.primary, bottom: -180, right: -60, opacity: 0.08 },
        ]}
      />
    </View>
  );
}

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  bottomInset?: number;
  contentStyle?: StyleProp<ViewStyle>;
}

export function Screen({ children, scroll = false, padded = true, bottomInset = 0, contentStyle }: ScreenProps) {
  const content = (
    <View
      style={[
        { flex: 1, paddingHorizontal: padded ? spacing.lg : 0, paddingBottom: bottomInset },
        !scroll && { flex: 1 },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <GlowBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        {scroll ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomInset + 16 }}
            keyboardShouldPersistTaps="handled"
          >
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </SafeAreaView>
    </View>
  );
}

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

export function GradientButton({
  title,
  onPress,
  icon,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  style,
  fullWidth,
}: GradientButtonProps) {
  const { colors } = useTheme();
  const height = size === 'lg' ? 56 : 46;
  const textColor =
    variant === 'primary' ? colors.onPrimary : variant === 'secondary' ? colors.text : colors.primary;

  const inner = (
    <View style={[styles.btnInner, { height, paddingHorizontal: size === 'lg' ? 24 : 18 }]}>
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon}
          <Text
            style={{
              color: textColor,
              fontSize: size === 'lg' ? 16.5 : 14.5,
              fontWeight: '700',
              letterSpacing: 0.1,
            }}
            numberOfLines={1}
          >
            {title}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        fullWidth && { width: '100%' },
        { opacity: disabled ? 0.5 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.btn,
            {
              borderRadius: height / 2,
              shadowColor: colors.primary,
              shadowOpacity: 0.4,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            },
          ]}
        >
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.btn,
            {
              borderRadius: height / 2,
              backgroundColor: variant === 'secondary' ? colors.surfaceAlt : 'transparent',
              borderColor: variant === 'secondary' ? colors.border : colors.primarySoft,
              borderWidth: 1,
            },
          ]}
        >
          {inner}
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  size = 42,
  variant = 'surface',
  style,
  accessibilityLabel,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  size?: number;
  variant?: 'surface' | 'primary' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.dangerSoft
        : variant === 'surface'
          ? colors.surfaceAlt
          : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderWidth: variant === 'surface' ? 1 : 0,
          borderColor: colors.border,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.border,
          padding: padded ? spacing.md : 0,
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.25 : 0.06,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surfaceAlt,
          borderColor: active ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          color: active ? colors.onPrimary : colors.textMuted,
          fontSize: 13,
          fontWeight: active ? '700' : '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SectionHeader({
  title,
  action,
  subtitle,
}: {
  title: string;
  action?: React.ReactNode;
  subtitle?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: colors.textDim, fontSize: 12.5, marginTop: 3 }}>{subtitle}</Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.md }} />;
}

export function StatusPill({
  label,
  tone = 'success',
  icon,
}: {
  label: string;
  tone?: 'success' | 'primary' | 'muted';
  icon?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const color = tone === 'success' ? colors.success : tone === 'primary' ? colors.primary : colors.textMuted;
  const bg = tone === 'success' ? colors.successSoft : tone === 'primary' ? colors.primarySoft : colors.surfaceAlt;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {icon}
      <Text style={{ color, fontSize: 11.5, fontWeight: '700', letterSpacing: 0.2 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  btn: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
});
