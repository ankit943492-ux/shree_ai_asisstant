import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  ArrowUp,
  History,
  ImagePlus,
  Mic,
  MicOff,
  Square,
  SquarePen,
  Sparkles,
  X,
} from 'lucide-react-native';
import { GlowBackground, IconButton } from '@/components/ui';
import { Orb } from '@/components/Orb';
import { MessageBubble, TypingBubble } from '@/components/MessageBubble';
import { WaveBars } from '@/components/WaveBars';
import { useApp } from '@/context/AppContext';
import { useTheme, useUI } from '@/context/UIProvider';
import { useSpeech } from '@/hooks/useSpeech';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { useCommandRunner } from '@/hooks/useCommandRunner';
import { AiError, chatComplete, toTurns } from '@/lib/ai';
import { ChatMessage } from '@/lib/types';
import { resolveLanguage, uid } from '@/lib/utils';
import { useKeyboardVisible } from '@/hooks/useKeyboardVisible';

const SUGGESTIONS = [
  { hi: 'तुम क्या-क्या कर सकते हो?', en: 'What can you do?' },
  { hi: 'चांद पर एक सुंदर कविता लिखो', en: 'Write a poem about the moon' },
  { hi: 'Quantum computing आसान भाषा में समझाओ', en: 'Explain quantum computing simply' },
  { hi: 'HTML में portfolio website बनाओ', en: 'Build a portfolio website in HTML' },
  { hi: 'आज की ताज़ा खबरें खोजो', en: 'Search today’s top news' },
];

export default function ChatScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { showToast } = useUI();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const {
    active,
    activeId,
    settings,
    createConversation,
    appendMessage,
    removeMessage,
    conversations,
  } = useApp();
  const runCommand = useCommandRunner();
  const { speak } = useSpeech();
  const voice = useVoiceInput();

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [attachment, setAttachment] = useState<{ uri: string; base64?: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const sendRef = useRef<(override?: string) => void>(() => undefined);

  const messages = active?.messages ?? [];
  const lang = resolveLanguage(settings.language, input || messages[messages.length - 1]?.content || '');

  useEffect(() => {
    if (voice.error) showToast(voice.error, { tone: 'error' });
  }, [voice.error, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(timer);
  }, [messages.length, busy]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async (override?: string) => {
      const text = (override ?? input).trim();
      if ((!text && !attachment) || busy) return;
      if (voice.listening) voice.stop();
      const localAttachment = attachment;
      setInput('');
      setAttachment(null);

      if (text && !localAttachment) {
        const outcome = await runCommand(text);
        if (outcome.handled) {
          const convId = activeId ?? createConversation('chat');
          appendMessage(convId, {
            id: uid('m'),
            role: 'user',
            content: text,
            createdAt: Date.now(),
          });
          const reply = outcome.cancelled
            ? lang === 'hi'
              ? 'ठीक है, रद्द कर दिया।'
              : 'Okay, cancelled.'
            : outcome.message || 'Done.';
          appendMessage(convId, {
            id: uid('m'),
            role: 'assistant',
            content: reply,
            createdAt: Date.now(),
            kind: 'command',
            error: outcome.result ? !outcome.result.ok : false,
          });
          if (settings.autoSpeak) speak(reply);
          return;
        }
      }

      const isNew = !activeId || !active;
      const convId = isNew ? createConversation('chat') : activeId;
      const existing = isNew ? [] : active.messages;
      const userMessage: ChatMessage = {
        id: uid('m'),
        role: 'user',
        content: text || (localAttachment ? 'Describe this image' : ''),
        createdAt: Date.now(),
        imageUrl: localAttachment?.uri,
        kind: localAttachment ? 'image' : 'text',
      };
      appendMessage(convId, userMessage);

      if (localAttachment && settings.provider !== 'custom') {
        const note =
          lang === 'hi'
            ? 'मैंने आपकी इमेज देखी है, लेकिन मुफ़्त टेक्स्ट मॉडल इमेज नहीं समझ सकता। Settings → AI Engine में vision मॉडल जोड़ें, या Image Studio में इमेज बनाएं और एडिट करें।'
            : 'I received your image, but the free text model cannot analyse pictures. Add a vision-capable model in Settings → AI Engine, or create and edit images in Image Studio.';
        appendMessage(convId, {
          id: uid('m'),
          role: 'assistant',
          content: note,
          createdAt: Date.now(),
          error: true,
        });
        if (settings.autoSpeak) speak(note);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setBusy(true);
      try {
        const reply = await chatComplete(toTurns([...existing, userMessage]), {
          settings,
          signal: controller.signal,
          imageDataUri: localAttachment?.base64
            ? `data:image/jpeg;base64,${localAttachment.base64}`
            : undefined,
        });
        appendMessage(convId, {
          id: uid('m'),
          role: 'assistant',
          content: reply,
          createdAt: Date.now(),
        });
        if (settings.autoSpeak) speak(reply);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof AiError ? err.message : 'Something went wrong while talking to Shree AI.';
        appendMessage(convId, {
          id: uid('m'),
          role: 'assistant',
          content: message,
          createdAt: Date.now(),
          error: true,
        });
        if (settings.autoSpeak) speak(message);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setBusy(false);
      }
    },
    [
      input,
      attachment,
      busy,
      voice,
      runCommand,
      activeId,
      createConversation,
      appendMessage,
      settings,
      speak,
      active,
      lang,
    ],
  );

  useEffect(() => {
    sendRef.current = (override?: string) => {
      sendMessage(override);
    };
  }, [sendMessage]);

  const pickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast('Photo permission is required to attach an image.', { tone: 'error' });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: settings.provider === 'custom',
      });
      if (!result.canceled && result.assets[0]) {
        setAttachment({ uri: result.assets[0].uri, base64: result.assets[0].base64 ?? undefined });
      }
    } catch {
      showToast('Could not open the photo picker.', { tone: 'error' });
    }
  };

  const toggleMic = async () => {
    if (voice.listening) {
      voice.stop();
      return;
    }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    await voice.start({
      lang: settings.language === 'hi' ? 'hi-IN' : 'en-US',
      onPartial: (text) => setInput(text),
      onFinal: (text) => {
        setInput(text);
        setTimeout(() => sendRef.current(text), 260);
      },
    });
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  const regenerate = async () => {
    if (!active || busy) return;
    const msgs = [...active.messages];
    let lastUser = -1;
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (msgs[i].role === 'user') {
        lastUser = i;
        break;
      }
    }
    if (lastUser < 0) return;
    for (let i = msgs.length - 1; i > lastUser; i -= 1) removeMessage(active.id, msgs[i].id);
    const base = msgs.slice(0, lastUser + 1);
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    try {
      const reply = await chatComplete(toTurns(base), { settings, signal: controller.signal });
      appendMessage(active.id, {
        id: uid('m'),
        role: 'assistant',
        content: reply,
        createdAt: Date.now(),
      });
      if (settings.autoSpeak) speak(reply);
    } catch (err) {
      if (controller.signal.aborted) return;
      appendMessage(active.id, {
        id: uid('m'),
        role: 'assistant',
        content: err instanceof AiError ? err.message : 'Could not regenerate the reply.',
        createdAt: Date.now(),
        error: true,
      });
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  const newChat = () => {
    if (busy) stopGeneration();
    voice.stop();
    createConversation('chat');
    setInput('');
    setAttachment(null);
  };

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;
  const canSend = (!!input.trim() || !!attachment) && !busy;

  return (
    <View style={{ flex: 1 }}>
      <GlowBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>
              {active?.title || 'New chat'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={{ color: colors.textDim, fontSize: 10.5, fontWeight: '600' }}>
                Shree AI • {settings.provider === 'free' ? 'Free model' : settings.model || 'Custom model'}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton
              icon={<History size={18} color={colors.text} />}
              onPress={() => router.push('/history' as never)}
              accessibilityLabel="Chat history"
            />
            <IconButton
              icon={<SquarePen size={18} color={colors.primary} />}
              variant="primary"
              onPress={newChat}
              accessibilityLabel="New chat"
            />
          </View>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          {messages.length === 0 ? (
            <View style={styles.empty}>
              <Orb size={130} state="idle" />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {lang === 'hi' ? 'नमस्ते! मैं श्री हूँ।' : "Namaste! I'm Shree."}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                {lang === 'hi'
                  ? 'कुछ भी पूछें — पढ़ाई, कोडिंग, कहानी, इमेज या फोन कमांड। हिंदी, English या Hinglish में।'
                  : 'Ask me anything — study, code, stories, images or phone commands. In Hindi, English or Hinglish.'}
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((suggestion) => {
                  const text = lang === 'hi' ? suggestion.hi : suggestion.en;
                  return (
                    <Pressable
                      key={suggestion.en}
                      onPress={() => sendRef.current(text)}
                      style={({ pressed }) => [
                        styles.suggestion,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Sparkles size={13} color={colors.primary} />
                      <Text style={{ color: colors.textMuted, fontSize: 12.5, flex: 1 }}>{text}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <MessageBubble
                  message={item}
                  onSpeak={(text) => speak(text)}
                  onRegenerate={regenerate}
                  isLastAssistant={item.id === lastAssistantId && index === messages.length - 1}
                />
              )}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
              ListFooterComponent={
                busy ? <TypingBubble label={lang === 'hi' ? 'श्री सोच रहा है' : 'Shree is thinking'} /> : null
              }
            />
          )}

          <View style={{ paddingBottom: keyboardVisible ? 8 : 88 }}>
            {voice.listening ? (
              <View style={[styles.listeningBar, { backgroundColor: colors.primarySoft }]}>
                <WaveBars active bars={9} height={16} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                  {voice.partial || (lang === 'hi' ? 'सुन रहा हूँ…' : 'Listening…')}
                </Text>
                <Pressable onPress={voice.stop} hitSlop={8}>
                  <MicOff size={15} color={colors.primary} />
                </Pressable>
              </View>
            ) : null}

            {attachment ? (
              <View style={[styles.attachPreview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Image source={{ uri: attachment.uri }} style={styles.attachImage} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>Image attached</Text>
                  <Text style={{ color: colors.textDim, fontSize: 11, marginTop: 2 }}>
                    {settings.provider === 'custom' ? 'Ask Shree about it' : 'Vision needs a custom model'}
                  </Text>
                </View>
                <Pressable onPress={() => setAttachment(null)} hitSlop={8}>
                  <X size={16} color={colors.textMuted} />
                </Pressable>
              </View>
            ) : null}

            <View
              style={[
                styles.inputBar,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <Pressable onPress={pickImage} style={styles.inputIcon} hitSlop={6}>
                <ImagePlus size={20} color={colors.textMuted} />
              </Pressable>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder={
                  lang === 'hi' ? 'श्री से कुछ भी पूछें…' : 'Message Shree… (Hindi ya English)'
                }
                placeholderTextColor={colors.textDim}
                style={[styles.textInput, { color: colors.text }]}
                multiline
                maxLength={4000}
                onSubmitEditing={() => sendMessage()}
                returnKeyType="send"
                blurOnSubmit={false}
              />
              <Pressable onPress={toggleMic} style={styles.inputIcon} hitSlop={6}>
                <Mic size={20} color={voice.listening ? colors.primary : colors.textMuted} />
              </Pressable>
              <Pressable onPress={busy ? stopGeneration : () => sendMessage()} disabled={!canSend && !busy}>
                <LinearGradient
                  colors={busy ? [colors.danger, colors.danger] : canSend ? [colors.primary, colors.primaryDeep] : [colors.surfaceRaised, colors.surfaceRaised]}
                  style={styles.sendBtn}
                >
                  {busy ? (
                    <Square size={16} color="#fff" fill="#fff" />
                  ) : (
                    <ArrowUp size={19} color={canSend ? colors.onPrimary : colors.textDim} strokeWidth={2.6} />
                  )}
                </LinearGradient>
              </Pressable>
            </View>
            <Text style={{ color: colors.textDim, fontSize: 9.5, textAlign: 'center', marginTop: 5 }}>
              Shree AI can make mistakes. Check important information.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 20,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 24,
    letterSpacing: -0.3,
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 320,
  },
  suggestions: {
    width: '100%',
    gap: 7,
    marginTop: 20,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  listeningBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  attachPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 7,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  attachImage: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginHorizontal: 12,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 24,
    borderWidth: 1,
  },
  inputIcon: {
    width: 34,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    maxHeight: 120,
    paddingTop: 8,
    paddingBottom: 8,
    lineHeight: 20,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
