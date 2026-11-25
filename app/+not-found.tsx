import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Compass } from 'lucide-react-native';

import { useTheme } from '@/context/UIProvider';
import { Screen } from '@/components/ui';
import { radii, spacing, typography } from '@/constants/theme';

export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerShown: false }} />
      <Screen scroll={false}>
        <View style={styles.container}>
          <View style={[styles.badge, { backgroundColor: colors.primarySoft, borderColor: colors.primaryGlow }]}>
            <Compass color={colors.primary} size={40} strokeWidth={1.6} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>यह स्क्रीन मौजूद नहीं है</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            This page does not exist. Let&apos;s get you back to SHREE AI.
          </Text>
          <Link href="/(tabs)" style={[styles.link, { backgroundColor: colors.primary }]}>
            <Text style={[styles.linkText, { color: colors.onPrimary }]}>Go to Home</Text>
          </Link>
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  badge: {
    width: 88,
    height: 88,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  title: {
    fontSize: typography.h2,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.body,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 22,
  },
  link: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  linkText: {
    fontSize: typography.body,
    fontWeight: '700',
  },
});
