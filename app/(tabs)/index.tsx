import React, { useMemo, useRef, useEffect } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  AlarmClock,
  ArrowRight,
  Camera,
  ChevronRight,
  Code2,
  Flashlight,
  Globe,
  Image as ImageIcon,
  MessageSquarePlus,
  Mic,
  Play,
  Search,
  Settings,
  Sparkles,
  Volume2,
  Wand2,
  Wifi,
  Zap,
} from 'lucide-react-native';
import { Screen, Card, GradientButton, IconButton, SectionHeader, StatusPill, Chip } from '@/components/ui';
import { Orb } from '@/components/Orb';
import { useApp } from '@/context/AppContext';
import { useTheme } from '@/context/UIProvider';
import { useCommandRunner } from '@/hooks/useCommandRunner';
import { greeting, relativeTime, truncate } from '@/lib/utils';
import { radii, spacing } from '@/constants/theme';

const TOOLS = [
  {
    id: 'chat',
    title: 'Ask anything',
    subtitle: 'Any question, any topic',
    icon: Sparkles,
    route: '/chat',
  },
  {
    id: 'image',
    title: 'Image studio',
    subtitle: 'Text to stunning images',
    icon: ImageIcon,
    route: '/tool/image',
  },
  {
    id: 'writer',
    title: 'Story & poetry',
    subtitle: 'Stories, poems, essays',
    icon: Wand2,
    route: '/tool/writer',
  },
  {
    id: 'code',
    title: 'Code studio',
    subtitle: 'Build & fix any code',
    icon: Code2,
    route: '/tool/code',
  },
  {
    id: 'appbuilder',
    title: 'App builder',
    subtitle: 'Describe it, preview it',
    icon: Zap,
    route: '/tool/appbuilder',
  },
  {
    id: 'search',
    title: 'Web search',
    subtitle: 'Live answers with sources',
    icon: Globe,
    route: '/tool/search',
  },
];

const COMMANDS = [
  { label: 'YouTube kholo', icon: Play, command: 'YouTube kholo' },
  { label: 'Camera kholo', icon: Camera, command: 'Camera kholo' },
  { label: 'Wi-Fi settings', icon: Wifi, command: 'Wi-Fi settings kholo' },
  { label: 'Flashlight on', icon: Flashlight, command: 'Flashlight on karo' },
  { label: 'Alarm 7:30 am', icon: AlarmClock, command: 'Set alarm 7:30 am' },
  { label: 'Volume kam', icon: Volume2, command: 'Volume kam karo' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { settings, conversations, createConversation, setActiveId } = useApp();
  const runCommand = useCommandRunner();
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(rise, { toValue: 0, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [fade, rise]);

  const recent = useMemo(
    () =>
      [...conversations]
        .filter((c) => c.messages.length > 0)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0],
    [conversations],
  );

  const openNewChat = () => {
    createConversation('chat');
    router.push('/chat' as never);
  };

  return (
    <Screen scroll bottomInset={110}>
      <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }] }}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <LinearGradient
              colors={['#FFD08A', colors.primary, colors.primaryDeep]}
              style={styles.logo}
            >
              <Text style={{ color: '#1B0E00', fontWeight: '900', fontSize: 17 }}>श्री</Text>
            </LinearGradient>
            <View>
              <Text style={{ color: colors.text, fontSize: 15.5, fontWeight: '900', letterSpacing: 0.4 }}>
                SHREE AI
              </Text>
              <Text style={{ color: colors.textDim, fontSize: 10, fontWeight: '700', letterSpacing: 1.6 }}>
                ASSISTANT
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton
              icon={<MessageSquarePlus size={19} color={colors.text} />}
              onPress={openNewChat}
              accessibilityLabel="New chat"
            />
            <IconButton
              icon={<Settings size={19} color={colors.text} />}
              onPress={() => router.push('/settings' as never)}
              accessibilityLabel="Settings"
            />
          </View>
        </View>

        <View style={styles.hero}>
          <Orb size={192} state="idle" />
          <View style={{ alignItems: 'center', marginTop: 26, gap: 6 }}>
            <StatusPill
              label="ONLINE • READY"
              tone="success"
              icon={<View style={[styles.liveDot, { backgroundColor: colors.success }]} />}
            />
            <Text style={[styles.greeting, { color: colors.text }]}>
              {greeting()}{settings.userName ? `, ${settings.userName}` : ''}
            </Text>
            <Text style={[styles.heroTitle, { color: colors.text }]}>
              I'm <Text style={{ color: colors.primary }}>Shree</Text>, your personal AI.
            </Text>
            <Text style={[styles.heroSub, { color: colors.textMuted }]}>
              Talk naturally, create anything, and control your phone — in Hindi or English.
            </Text>
          </View>

          <View style={styles.heroActions}>
            <GradientButton
              title="Talk to Shree"
              size="lg"
              icon={<Mic size={19} color={colors.onPrimary} />}
              onPress={() => router.push('/voice' as never)}
              style={{ flex: 1 }}
            />
            <Pressable
              onPress={openNewChat}
              style={[styles.chatBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
            >
              <MessageSquarePlus size={19} color={colors.primary} />
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>Chat</Text>
            </Pressable>
          </View>

          <View style={styles.langRow}>
            {['हिंदी', 'English', 'Hinglish'].map((lang) => (
              <View key={lang} style={[styles.langPill, { borderColor: colors.border }]}>
                <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600' }}>{lang}</Text>
              </View>
            ))}
            <Text style={{ color: colors.textDim, fontSize: 11 }}>Voice + text</Text>
          </View>
        </View>

        <SectionHeader
          title="What can I do?"
          subtitle="Pick a tool and start creating"
          action={
            <Pressable onPress={() => router.push('/tools' as never)} style={styles.seeAll}>
              <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700' }}>All tools</Text>
              <ChevronRight size={14} color={colors.primary} />
            </Pressable>
          }
        />
        <View style={styles.grid}>
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Pressable
                key={tool.id}
                onPress={() => router.push(tool.route as never)}
                style={({ pressed }) => [
                  styles.toolCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <View style={[styles.toolIcon, { backgroundColor: colors.primarySoft }]}>
                  <Icon size={19} color={colors.primary} strokeWidth={2.2} />
                </View>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 10 }}>
                  {tool.title}
                </Text>
                <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>
                  {tool.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SectionHeader title="Your phone, under control" subtitle="Tap to run a real command" />
        <Card style={{ padding: 14 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {COMMANDS.map((cmd) => {
              const Icon = cmd.icon;
              return (
                <Chip
                  key={cmd.label}
                  label={cmd.label}
                  icon={<Icon size={13} color={colors.textMuted} />}
                  onPress={() => runCommand(cmd.command)}
                />
              );
            })}
          </View>
          <View style={[styles.commandHint, { borderTopColor: colors.border }]}>
            <Zap size={13} color={colors.primary} />
            <Text style={{ color: colors.textDim, fontSize: 11.5, flex: 1, lineHeight: 17 }}>
              Commands run with your permission. Restricted actions open the correct Android settings
              instead of faking a result.
            </Text>
          </View>
        </Card>

        {recent ? (
          <>
            <SectionHeader title="Continue where you left off" />
            <Pressable
              onPress={() => {
                setActiveId(recent.id);
                router.push('/chat' as never);
              }}
            >
              <Card style={{ padding: 15 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[styles.recentIcon, { backgroundColor: colors.primarySoft }]}>
                    <Search size={17} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }} numberOfLines={1}>
                      {truncate(recent.title, 42)}
                    </Text>
                    <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                      {recent.messages.length} messages • {relativeTime(recent.updatedAt)}
                    </Text>
                  </View>
                  <ArrowRight size={17} color={colors.primary} />
                </View>
              </Card>
            </Pressable>
          </>
        ) : null}

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Text style={{ color: colors.textDim, fontSize: 11, textAlign: 'center', lineHeight: 17 }}>
            SHREE AI ASSISTANT • Real AI model, live web search and Android intents.
          </Text>
        </View>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    marginTop: 30,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  heroSub: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 2,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    borderRadius: 28,
    borderWidth: 1,
    height: 56,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toolCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
    minHeight: 118,
  },
  toolIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commandHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 12,
  },
  recentIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
  },
});
