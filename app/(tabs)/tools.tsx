import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  ChevronRight,
  Code2,
  Globe,
  Image as ImageIcon,
  Languages,
  ListChecks,
  Mail,
  PenLine,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react-native';
import { Screen, Card, SectionHeader, Chip, StatusPill } from '@/components/ui';
import { useTheme } from '@/context/UIProvider';
import { TOOL_DEFS } from '@/lib/tools';
import { radii, spacing } from '@/constants/theme';

const ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  image: ImageIcon,
  pen: PenLine,
  code: Code2,
  zap: Zap,
  languages: Languages,
  list: ListChecks,
  book: BookOpen,
  mail: Mail,
  globe: Globe,
};

const CATEGORIES = ['All', 'Create', 'Build', 'Learn', 'Discover'] as const;

export default function ToolsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const tools = useMemo(
    () => (category === 'All' ? TOOL_DEFS : TOOL_DEFS.filter((tool) => tool.category === category)),
    [category],
  );

  const featured = TOOL_DEFS[0];

  return (
    <Screen scroll bottomInset={110}>
      <View style={styles.header}>
        <View>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 }}>
            AI Tools
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 3 }}>
            Create, build and discover with Shree
          </Text>
        </View>
        <StatusPill label="9 TOOLS" tone="primary" icon={<Sparkles size={11} color={colors.primary} />} />
      </View>

      <Pressable onPress={() => router.push('/tool/image' as never)} style={{ marginTop: 18 }}>
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep, '#A63A0D']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.featured}
        >
          <View style={styles.featuredGlow} />
          <View style={{ flex: 1 }}>
            <View style={styles.featuredBadge}>
              <Wand2 size={12} color="#2A1400" />
              <Text style={{ color: '#2A1400', fontSize: 10, fontWeight: '900', letterSpacing: 0.7 }}>
                FEATURED
              </Text>
            </View>
            <Text style={{ color: '#FFF6EA', fontSize: 22, fontWeight: '900', marginTop: 12 }}>
              {featured.title}
            </Text>
            <Text style={{ color: 'rgba(255,246,234,0.85)', fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
              Turn any idea into a realistic, 3D, cartoon or cinematic image in seconds.
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
              <Text style={{ color: '#FFF6EA', fontSize: 12.5, fontWeight: '800' }}>Open studio</Text>
              <ChevronRight size={15} color="#FFF6EA" />
            </View>
          </View>
          <View style={styles.featuredIcon}>
            <ImageIcon size={40} color="rgba(255,246,234,0.9)" strokeWidth={1.5} />
          </View>
        </LinearGradient>
      </Pressable>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
        {CATEGORIES.map((item) => (
          <Chip key={item} label={item} active={category === item} onPress={() => setCategory(item)} />
        ))}
      </View>

      <SectionHeader title={category === 'All' ? 'All tools' : category} subtitle="Tap a tool to begin" />

      <View style={styles.grid}>
        {tools.map((tool) => {
          const Icon = ICONS[tool.icon] || Sparkles;
          return (
            <Pressable
              key={tool.id}
              onPress={() => router.push(`/tool/${tool.id}` as never)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                <Icon size={20} color={colors.primary} strokeWidth={2.1} />
              </View>
              <Text style={{ color: colors.text, fontSize: 14.5, fontWeight: '800', marginTop: 11 }}>
                {tool.title}
              </Text>
              <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 4, lineHeight: 16 }} numberOfLines={2}>
                {tool.subtitle}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800', letterSpacing: 0.4 }}>
                  {tool.category.toUpperCase()}
                </Text>
                <ChevronRight size={13} color={colors.textDim} />
              </View>
            </Pressable>
          );
        })}
      </View>

      <Card style={{ marginTop: spacing.xl, padding: 16 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Zap size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 14, fontWeight: '800' }}>
              Everything is powered by a real AI model
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 4 }}>
              Images are generated live, code is written by the model, and search answers cite real
              sources. Add your own provider in Settings for unlimited use.
            </Text>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  featured: {
    borderRadius: 26,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#FF8C00',
    shadowOpacity: 0.35,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  featuredGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.18)',
    top: -70,
    right: -30,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,246,234,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
  },
  featuredIcon: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: 'rgba(0,0,0,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
    minHeight: 152,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: 12,
  },
});
