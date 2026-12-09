import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Settings2,
  Volume2,
  VolumeX,
  X,
  Minus,
  Plus,
} from 'lucide-react-native';
import { GlowBackground, IconButton, Chip, GradientButton, StatusPill } from '@/components/ui';
import { Orb, OrbState } from '@/components/Orb';
import { WaveBars } from '@/components/WaveBars';
import { useApp } from '@/context/AppContext';
import { useTheme, useUI } from '@/context/UIProvider';
import { useSpeech } from '@/hooks/useSpeech';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { useCommandRunner } from '@/hooks/useCommandRunner';
import { AiError, chatComplete, toTurns } from '@/lib/ai';
import { ChatMessage } from '@/lib/types';
import { formatDuration, resolveLanguage, uid } from '@/lib/utils';
import { isStopCommand, isWakePhrase, stripWakePhrase } from '@/lib/wakeWord';

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking' | 'ended';

const WAKE_GREETING = 'Hello! Main Shree hoon. Bataiye, main aapki kya madad kar sakta hoon?';

export default function VoiceScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { showToast } = useUI();
  const {
    settings,
    active,
    createConversation,
    appendMessage,
    setActiveId,
    updateSettings,
  } = useApp();
  const runCommand = useCommandRunner();
  const { speak, stop: stopSpeech } = useSpeech();
  const voice = useVoiceInput();

  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [partial, setPartial] = useState('');
  const [lastReply, setLastReply] = useState('');
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [convId, setConvId] = useState<string | null>(null);
  const [wakeEnabled, setWakeEnabled] = useState(false);
  const wakeRef = useRef(false);
  const startCallRef = useRef<() => void>(() => undefined);

  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const speakerRef = useRef(true);
  const convIdRef = useRef<string | null>(null);
  const processingRef = useRef(false);
  const finalHandlerRef = useRef<(text: string) => void>(() => undefined);

  const lang = settings.language === 'hi' ? 'hi' : settings.language === 'en' ? 'en' : 'en';
  const speechLang = settings.language === 'hi' ? 'hi-IN' : 'en-US';

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    speakerRef.current = speaker;
  }, [speaker]);

  useEffect(() => {
    if (phase === 'idle' || phase === 'ended') return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (voice.error) showToast(voice.error, { tone: 'error' });
  }, [voice.error, showToast]);

  const startListening = useCallback(async () => {
    if (!activeRef.current || mutedRef.current) return;
    setPhase('listening');
    setPartial('');
    await voice.start({
      lang: speechLang,
      autoRestart: false,
      onPartial: (text) => setPartial(text),
      onFinal: (text) => finalHandlerRef.current(text),
    });
  }, [speechLang, voice]);

  const respond = useCallback(
    async (reply: string, targetConv: string) => {
      setLastReply(reply);
      appendMessage(targetConv, {
        id: uid('m'),
        role: 'assistant',
        content: reply,
        createdAt: Date.now(),
      });
      if (!activeRef.current) return;
      if (speakerRef.current) {
        setPhase('speaking');
        await new Promise<void>((resolve) => {
          speak(reply, { onDone: resolve }).catch(() => resolve());
          setTimeout(resolve, 45000);
        });
      }
      if (activeRef.current && !mutedRef.current) {
        startListening();
      } else if (activeRef.current) {
        setPhase('idle');
      }
    },
    [appendMessage, speak, startListening],
  );

  const handleFinal = useCallback(
    async (raw: string) => {
      if (!activeRef.current || processingRef.current) return;
      let text = raw.trim();
      if (!text) return;

      // "Stop / ruko / chup" silences the assistant while it is speaking.
      if (isStopCommand(text)) {
        stopSpeech();
        setPartial('');
        setPhase(activeRef.current ? 'listening' : 'idle');
        if (activeRef.current) startListening();
        return;
      }

      const hadWake = isWakePhrase(text);
      text = stripWakePhrase(text);
      if (!text) {
        setPartial('');
        await respond(
          lang === 'hi' ? 'हाँ, बोलिए — मैं सुन रहा हूँ।' : "Yes, I'm listening.",
          convIdRef.current || '',
        );
        return;
      }
      if (!hadWake && text.length < 2) return;

      processingRef.current = true;
      setPartial('');
      setPhase('thinking');
      const targetConv = convIdRef.current;
      if (!targetConv) {
        processingRef.current = false;
        return;
      }
      const history = active?.messages ?? [];
      const userMessage: ChatMessage = {
        id: uid('m'),
        role: 'user',
        content: text,
        createdAt: Date.now(),
      };
      appendMessage(targetConv, userMessage);

      try {
        const outcome = await runCommand(text);
        if (outcome.handled) {
          const reply = outcome.cancelled
            ? lang === 'hi'
              ? 'ठीक है, रद्द कर दिया।'
              : 'Okay, cancelled.'
            : outcome.message || 'Done.';
          appendMessage(targetConv, {
            id: uid('m'),
            role: 'assistant',
            content: reply,
            createdAt: Date.now(),
            kind: 'command',
            error: outcome.result ? !outcome.result.ok : false,
          });
          setLastReply(reply);
          if (activeRef.current && speakerRef.current) {
            setPhase('speaking');
            await new Promise<void>((resolve) => {
              speak(reply, { onDone: resolve }).catch(() => resolve());
              setTimeout(resolve, 45000);
            });
          }
          if (activeRef.current && !mutedRef.current) startListening();
          else if (activeRef.current) setPhase('idle');
          return;
        }

        const reply = await chatComplete(toTurns([...history, userMessage]), { settings });
        await respond(reply, targetConv);
      } catch (err) {
        const message =
          err instanceof AiError ? err.message : 'I could not reach the AI service. Please try again.';
        await respond(message, targetConv);
      } finally {
        processingRef.current = false;
      }
    },
    [active, appendMessage, lang, respond, runCommand, settings, speak, startListening],
  );

  useEffect(() => {
    finalHandlerRef.current = (text: string) => {
      handleFinal(text);
    };
  }, [handleFinal]);

  useFocusEffect(
    React.useCallback(() => {
      return () => {
        if (activeRef.current) {
          activeRef.current = false;
          setPhase('idle');
        }
        wakeRef.current = false;
        setWakeEnabled(false);
        voice.abort();
        stopSpeech();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const startWake = async () => {
    const permission = await voice.requestPermission();
    if (!permission) {
      showToast('Microphone permission is needed for the wake word.', { tone: 'error' });
      return;
    }
    wakeRef.current = true;
    setWakeEnabled(true);
    setPhase('idle');
    await voice.start({
      lang: settings.language === 'hi' ? 'hi-IN' : 'en-IN',
      autoRestart: true,
      onPartial: (text) => {
        if (wakeRef.current && isWakePhrase(text)) {
          setPartial(text);
        }
      },
      onFinal: (text) => {
        if (!wakeRef.current) return;
        if (isWakePhrase(text)) {
          wakeRef.current = false;
          setWakeEnabled(false);
          voice.stop();
          setPartial('');
          setTimeout(() => startCallRef.current(), 300);
        }
      },
    });
  };

  const toggleWake = () => {
    if (wakeEnabled || wakeRef.current) {
      wakeRef.current = false;
      setWakeEnabled(false);
      voice.abort();
      setPartial('');
      updateSettings({ wakeWordEnabled: false });
      showToast('Wake word off');
    } else {
      updateSettings({ wakeWordEnabled: true });
      startWake();
      showToast('Say “Hey Shree” to start a call', { tone: 'success' });
    }
  };

  const startCall = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    const permission = await voice.requestPermission();
    if (!permission) {
      showToast('Microphone permission is needed for a voice call.', { tone: 'error' });
      return;
    }

    const id = createConversation('voice', 'Voice call');
    convIdRef.current = id;
    setConvId(id);
    activeRef.current = true;
    setMuted(false);
    setSpeaker(true);
    setElapsed(0);
    setPartial('');
    const greeting = WAKE_GREETING;
    appendMessage(id, {
      id: uid('m'),
      role: 'assistant',
      content: greeting,
      createdAt: Date.now(),
    });
    setLastReply(greeting);
    setPhase('speaking');
    if (speakerRef.current) {
      await new Promise<void>((resolve) => {
        speak(greeting, { onDone: resolve }).catch(() => resolve());
        setTimeout(resolve, 45000);
      });
    }
    if (activeRef.current) startListening();
  };

  useEffect(() => {
    startCallRef.current = () => {
      startCall();
    };
  });

  const wakeParam = useLocalSearchParams<{ wake?: string }>().wake;
  useEffect(() => {
    if (!wakeParam) return;
    const timer = setTimeout(() => {
      if (!activeRef.current) startCallRef.current();
    }, 400);
    return () => clearTimeout(timer);
  }, [wakeParam]);

  const endCall = () => {
    activeRef.current = false;
    voice.abort();
    stopSpeech();
    setPhase('ended');
    setPartial('');
    processingRef.current = false;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) {
      voice.abort();
      stopSpeech();
      setPhase('idle');
    } else if (activeRef.current) {
      startListening();
    }
  };

  const toggleSpeaker = () => {
    const next = !speaker;
    setSpeaker(next);
    speakerRef.current = next;
    if (!next) {
      stopSpeech();
      if (activeRef.current && !mutedRef.current) setPhase('idle');
    }
  };

  const interrupt = () => {
    stopSpeech();
    if (activeRef.current && !mutedRef.current) {
      startListening();
    }
  };

  const orbState: OrbState =
    phase === 'listening'
      ? 'listening'
      : phase === 'speaking'
        ? 'speaking'
        : phase === 'thinking'
          ? 'thinking'
          : 'idle';

  const statusLabel =
    phase === 'listening'
      ? lang === 'hi'
        ? 'सुन रहा हूँ…'
        : 'Listening…'
      : phase === 'thinking'
        ? lang === 'hi'
          ? 'सोच रहा हूँ…'
          : 'Thinking…'
        : phase === 'speaking'
          ? lang === 'hi'
            ? 'श्री बोल रहा है…'
            : 'Shree is speaking…'
          : phase === 'ended'
            ? 'Call ended'
            : muted
              ? 'Muted'
              : 'Tap start to talk';

  return (
    <View style={{ flex: 1 }}>
      <GlowBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <LinearGradient colors={[colors.primary, colors.primaryDeep]} style={styles.callBadge}>
              <Phone size={16} color={colors.onPrimary} />
            </LinearGradient>
            <View>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>AI Voice Call</Text>
              <Text style={{ color: colors.textDim, fontSize: 10.5, fontWeight: '600' }}>
                {phase === 'idle' ? 'Ready' : phase === 'ended' ? 'Disconnected' : formatDuration(elapsed)} •{' '}
                {settings.voiceGender === 'female' ? 'Female voice' : 'Male voice'}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton
              icon={<Settings2 size={18} color={colors.text} />}
              onPress={() => setSettingsOpen(true)}
              accessibilityLabel="Voice settings"
            />
            {convId ? (
              <IconButton
                icon={<ScrollTextIcon color={colors.primary} />}
                onPress={() => {
                  setActiveId(convId);
                  router.push('/chat' as never);
                }}
                accessibilityLabel="Open transcript in chat"
              />
            ) : null}
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <StatusPill
            label={phase === 'ended' ? 'CALL ENDED' : activeRef.current ? 'CONNECTED' : 'STANDBY'}
            tone={phase === 'ended' ? 'muted' : 'success'}
            icon={
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: phase === 'ended' ? colors.textDim : colors.success,
                }}
              />
            }
          />

          <Pressable onPress={phase === 'speaking' ? interrupt : undefined} style={{ marginTop: 22 }}>
            <Orb size={220} state={orbState} />
          </Pressable>

          <Text style={[styles.status, { color: colors.text }]}>{statusLabel}</Text>
          <Text style={[styles.partial, { color: colors.primary }]} numberOfLines={2}>
            {partial ||
              (phase === 'listening'
                ? lang === 'hi'
                  ? '“श्री, YouTube खोलो” जैसा कुछ कहें'
                  : 'Try “Shree, open YouTube”'
                : '')}
          </Text>

          <View style={{ height: 26, justifyContent: 'center' }}>
            <WaveBars active={phase === 'speaking' || phase === 'listening'} bars={11} height={30} />
          </View>

          {lastReply ? (
            <View
              style={[
                styles.replyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={{ color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>
                SHREE
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 13.5, lineHeight: 20, marginTop: 4 }} numberOfLines={4}>
                {lastReply}
              </Text>
            </View>
          ) : null}

          {phase === 'idle' || phase === 'ended' ? (
            <>
              <Pressable
                onPress={toggleWake}
                style={[
                  styles.wakeRow,
                  {
                    backgroundColor: wakeEnabled ? colors.primarySoft : colors.surfaceAlt,
                    borderColor: wakeEnabled ? colors.primary : colors.border,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Mic size={14} color={wakeEnabled ? colors.primary : colors.textMuted} />
                  <Text style={{ color: wakeEnabled ? colors.primary : colors.textMuted, fontSize: 12, fontWeight: '700' }}>
                    {wakeEnabled ? 'Listening for “Hey Shree”…' : 'Enable “Hey Shree” wake word'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.wakeDot,
                    { backgroundColor: wakeEnabled ? colors.success : colors.textDim },
                  ]}
                />
              </Pressable>
              <GradientButton
              title={phase === 'ended' ? 'Start a new call' : 'Start voice call'}
              size="lg"
              icon={<Phone size={19} color={colors.onPrimary} />}
                onPress={startCall}
                fullWidth
                style={{ marginTop: 12 }}
              />
            </>
          ) : (
            <View style={styles.controls}>
              <ControlButton
                label={muted ? 'Unmute' : 'Mute'}
                icon={
                  muted ? (
                    <MicOff size={22} color={colors.text} />
                  ) : (
                    <Mic size={22} color={colors.text} />
                  )
                }
                onPress={toggleMute}
                active={muted}
              />
              <Pressable onPress={endCall} style={styles.endBtn}>
                <LinearGradient
                  colors={[colors.danger, '#D92D45']}
                  style={[styles.endInner, { shadowColor: colors.danger }]}
                >
                  <PhoneOff size={26} color="#fff" />
                </LinearGradient>
              </Pressable>
              <ControlButton
                label={speaker ? 'Speaker' : 'Silent'}
                icon={
                  speaker ? (
                    <Volume2 size={22} color={colors.text} />
                  ) : (
                    <VolumeX size={22} color={colors.text} />
                  )
                }
                onPress={toggleSpeaker}
                active={!speaker}
              />
            </View>
          )}

          <Text style={{ color: colors.textDim, fontSize: 10.5, textAlign: 'center', marginTop: 16, lineHeight: 16 }}>
            {phase === 'speaking'
              ? 'Tap the orb to interrupt Shree and speak.'
              : 'Shree listens only while this screen is open. No background recording.'}
          </Text>
        </ScrollView>
      </SafeAreaView>

      <Modal visible={settingsOpen} transparent animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
        <View style={[styles.sheetBackdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
            <View style={styles.sheetHeader}>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>Voice settings</Text>
              <Pressable onPress={() => setSettingsOpen(false)} hitSlop={10}>
                <X size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.sheetLabel, { color: colors.textMuted }]}>Voice</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip
                label="Female"
                active={settings.voiceGender === 'female'}
                onPress={() => updateSettings({ voiceGender: 'female' })}
              />
              <Chip
                label="Male"
                active={settings.voiceGender === 'male'}
                onPress={() => updateSettings({ voiceGender: 'male' })}
              />
            </View>

            <Text style={[styles.sheetLabel, { color: colors.textMuted }]}>Language</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip
                label="Auto"
                active={settings.language === 'auto'}
                onPress={() => updateSettings({ language: 'auto' })}
              />
              <Chip
                label="हिंदी"
                active={settings.language === 'hi'}
                onPress={() => updateSettings({ language: 'hi' })}
              />
              <Chip
                label="English"
                active={settings.language === 'en'}
                onPress={() => updateSettings({ language: 'en' })}
              />
              <Chip
                label="Hinglish"
                active={settings.language === 'hinglish'}
                onPress={() => updateSettings({ language: 'hinglish' })}
              />
            </View>

            <Text style={[styles.sheetLabel, { color: colors.textMuted }]}>Speaking speed</Text>
            <View style={styles.rateRow}>
              <Pressable
                onPress={() => updateSettings({ voiceRate: Math.max(0.6, Math.round((settings.voiceRate - 0.1) * 10) / 10) })}
                style={[styles.rateBtn, { borderColor: colors.border }]}
              >
                <Minus size={16} color={colors.text} />
              </Pressable>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800', width: 60, textAlign: 'center' }}>
                {settings.voiceRate.toFixed(1)}x
              </Text>
              <Pressable
                onPress={() => updateSettings({ voiceRate: Math.min(1.5, Math.round((settings.voiceRate + 0.1) * 10) / 10) })}
                style={[styles.rateBtn, { borderColor: colors.border }]}
              >
                <Plus size={16} color={colors.text} />
              </Pressable>
            </View>

            <View style={[styles.note, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.textMuted, fontSize: 11.5, lineHeight: 17 }}>
                Hindi and English voices depend on the voices installed on your device. Change gender or
                speed and start a new call to hear the difference.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ControlButton({
  label,
  icon,
  onPress,
  active,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  active?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Pressable
        onPress={onPress}
        style={[
          styles.controlBtn,
          {
            backgroundColor: active ? colors.primary : colors.surfaceRaised,
            borderColor: active ? colors.primary : colors.border,
          },
        ]}
      >
        {icon}
      </Pressable>
      <Text style={{ color: colors.textDim, fontSize: 10.5, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

function ScrollTextIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 16, height: 16, justifyContent: 'center', gap: 3 }}>
      <View style={{ height: 2, borderRadius: 1, backgroundColor: color, width: 16 }} />
      <View style={{ height: 2, borderRadius: 1, backgroundColor: color, width: 12 }} />
      <View style={{ height: 2, borderRadius: 1, backgroundColor: color, width: 14 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  callBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 110,
  },
  status: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 26,
    letterSpacing: -0.3,
  },
  partial: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    minHeight: 20,
    textAlign: 'center',
  },
  replyCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginTop: 10,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
    marginTop: 18,
  },
  controlBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endBtn: {
    shadowColor: '#FF5A6A',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  endInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    padding: 22,
    paddingBottom: 34,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sheetLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rateBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wakeRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 16,
  },
  wakeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  note: {
    borderRadius: 14,
    padding: 12,
    marginTop: 18,
  },
});
