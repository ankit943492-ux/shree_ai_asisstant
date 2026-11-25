import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { AlertCircle, ExternalLink, RotateCcw, Terminal, Volume2 } from 'lucide-react-native';
import { ChatMessage } from '@/lib/types';
import { useTheme, useUI } from '@/context/UIProvider';
import { MarkdownText } from './MarkdownText';

interface MessageBubbleProps {
  message: ChatMessage;
  onSpeak?: (text: string) => void;
  onRegenerate?: () => void;
  isLastAssistant?: boolean;
}

export function MessageBubble({ message, onSpeak, onRegenerate, isLastAssistant }: MessageBubbleProps) {
  const { colors } = useTheme();
  const { showToast } = useUI();
  const isUser = message.role === 'user';

  const copy = async () => {
    await Clipboard.setStringAsync(message.content);
    showToast('Message copied', { tone: 'success' });
  };

  if (isUser) {
    return (
      <View style={styles.userRow}>
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.userBubble, { borderBottomRightRadius: 6 }]}
        >
          <Text selectable style={{ color: colors.bubbleUserText, fontSize: 15, lineHeight: 22 }}>
            {message.content}
          </Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.aiRow}>
      <LinearGradient
        colors={['#FFD08A', colors.primary, colors.primaryDeep]}
        style={styles.avatar}
      >
        <Text style={{ color: '#1B0E00', fontSize: 12, fontWeight: '900' }}>श्री</Text>
      </LinearGradient>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.aiHeader}>
          <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '800', letterSpacing: 0.2 }}>
            Shree AI
          </Text>
          {message.error ? (
            <View style={styles.errorTag}>
              <AlertCircle size={11} color={colors.danger} />
              <Text style={{ color: colors.danger, fontSize: 10.5, fontWeight: '700' }}>Error</Text>
            </View>
          ) : null}
        </View>

        <Pressable onLongPress={copy} delayLongPress={400}>
          <View
            style={[
              styles.aiBubble,
              {
                backgroundColor: colors.bubbleAi,
                borderColor: message.error ? colors.dangerSoft : colors.border,
                borderWidth: 1,
              },
            ]}
          >
            {message.kind === 'command' ? (
              <View style={styles.commandHeader}>
                <Terminal size={13} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 }}>
                  MOBILE COMMAND
                </Text>
              </View>
            ) : null}

            {message.imageUrl ? (
              <Image
                source={{ uri: message.imageUrl }}
                style={styles.generatedImage}
                resizeMode="cover"
              />
            ) : null}

            {message.content ? (
              <MarkdownText content={message.content} selectable />
            ) : null}

            {message.sources && message.sources.length > 0 ? (
              <View style={styles.sources}>
                <Text style={{ color: colors.textDim, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 }}>
                  SOURCES
                </Text>
                {message.sources.map((source, index) => (
                  <Pressable
                    key={`${source.url}-${index}`}
                    onPress={() => Linking.openURL(source.url)}
                    style={[styles.sourceRow, { borderColor: colors.border }]}
                  >
                    <Text style={{ color: colors.textMuted, fontSize: 12.5, flex: 1 }} numberOfLines={1}>
                      {index + 1}. {source.title}
                    </Text>
                    <ExternalLink size={12} color={colors.primary} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </Pressable>

        {!message.error ? (
          <View style={styles.actions}>
            {onSpeak ? (
              <Pressable onPress={() => onSpeak(message.content)} style={styles.actionBtn} hitSlop={6}>
                <Volume2 size={13} color={colors.textDim} />
                <Text style={[styles.actionText, { color: colors.textDim }]}>Listen</Text>
              </Pressable>
            ) : null}
            {isLastAssistant && onRegenerate ? (
              <Pressable onPress={onRegenerate} style={styles.actionBtn} hitSlop={6}>
                <RotateCcw size={12} color={colors.textDim} />
                <Text style={[styles.actionText, { color: colors.textDim }]}>Regenerate</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function TypingBubble({ label = 'Shree is thinking' }: { label?: string }) {
  const { colors } = useTheme();
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;
  const dots = [dot1, dot2, dot3];

  useEffect(() => {
    const animations = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 160),
          Animated.timing(dot, { toValue: 1, duration: 380, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 380, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      ),
    );
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, []);

  return (
    <View style={styles.aiRow}>
      <LinearGradient colors={['#FFD08A', colors.primary, colors.primaryDeep]} style={styles.avatar}>
        <Text style={{ color: '#1B0E00', fontSize: 12, fontWeight: '900' }}>श्री</Text>
      </LinearGradient>
      <View
        style={[
          styles.aiBubble,
          { backgroundColor: colors.bubbleAi, borderColor: colors.border, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
        ]}
      >
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {dots.map((dot, index) => (
            <Animated.View
              key={index}
              style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, opacity: dot }}
            />
          ))}
        </View>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 16,
    paddingLeft: 40,
  },
  userBubble: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 11,
    maxWidth: '92%',
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 16,
    paddingRight: 20,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
    paddingLeft: 2,
  },
  errorTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  aiBubble: {
    borderRadius: 18,
    borderTopLeftRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  commandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  generatedImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 14,
    marginBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  sources: {
    marginTop: 10,
    gap: 6,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  actions: {
    flexDirection: 'row',
    gap: 14,
    paddingLeft: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
