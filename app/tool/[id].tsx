import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  ImagePlus,
  Languages,
  ListChecks,
  Mail,
  PenLine,
  Play,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Square,
  Volume2,
  Wand2,
  X,
  Zap,
} from 'lucide-react-native';
import { GlowBackground, Card, GradientButton, IconButton, Chip, StatusPill } from '@/components/ui';
import { MarkdownText } from '@/components/MarkdownText';
import { HtmlPreview } from '@/components/HtmlPreview';
import { WaveBars } from '@/components/WaveBars';
import { useApp } from '@/context/AppContext';
import { useTheme, useUI } from '@/context/UIProvider';
import { useSpeech } from '@/hooks/useSpeech';
import { AiError, buildImageUrl, chatComplete, searchAnswer, webSearch } from '@/lib/ai';
import { exportTextFile, saveImageToDevice, shareText } from '@/lib/files';
import { getTool } from '@/lib/tools';
import { SearchSource } from '@/lib/types';
import { resolveLanguage, truncate, uid } from '@/lib/utils';
import { radii, spacing } from '@/constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

const ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  image: ImagePlus,
  pen: PenLine,
  code: Code2,
  zap: Zap,
  languages: Languages,
  list: ListChecks,
  book: BookOpen,
  mail: Mail,
  globe: Globe,
};

const IMAGE_STYLES = ['Realistic', '3D render', 'Cartoon', 'Anime', 'Cinematic', 'Digital art', 'Watercolor'];
const RATIOS = [
  { label: 'Square', width: 1024, height: 1024 },
  { label: 'Portrait', width: 832, height: 1216 },
  { label: 'Landscape', width: 1216, height: 832 },
];

const WRITER_TYPES = ['Story', 'Poem', 'Essay', 'Email', 'Caption', 'Script', 'Article'];
const WRITER_LENGTHS = ['Short', 'Medium', 'Long'];
const CODE_LANGS = ['HTML', 'Python', 'JavaScript', 'Kotlin', 'Java', 'React Native', 'CSS'];
const SUMMARY_STYLES = ['Short', 'Bullets', 'Detailed'];
const STUDY_LEVELS = ['Class 6-10', 'Class 11-12', 'College', 'Simple'];
const EMAIL_TYPES = ['Email', 'LinkedIn post', 'Instagram caption', 'Tweet', 'WhatsApp message', 'Cover letter'];
const EMAIL_TONES = ['Professional', 'Friendly', 'Persuasive', 'Casual'];
const TRANSLATE_TARGETS = ['Hindi', 'English', 'Hinglish', 'Spanish', 'French', 'German', 'Arabic', 'Japanese'];

function extractCode(text: string): string | null {
  const match = text.match(/```[a-zA-Z0-9+#-]*\n([\s\S]*?)```/);
  return match ? match[1].replace(/\n$/, '') : null;
}

function looksLikeHtml(code: string): boolean {
  return /<\s*(!doctype|html|body|div|section|main|head)/i.test(code);
}

export default function ToolScreen() {
  const { id, q } = useLocalSearchParams<{ id: string; q?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { showToast, confirm } = useUI();
  const { settings, createConversation, appendMessage, setActiveId } = useApp();
  const { speak } = useSpeech();
  const tool = getTool(String(id));

  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [imageStyle, setImageStyle] = useState('Realistic');
  const [ratio, setRatio] = useState(0);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [reference, setReference] = useState<{ uri: string; dataUri?: string } | null>(null);
  const [referenceUrl, setReferenceUrl] = useState('');

  const [writerType, setWriterType] = useState('Story');
  const [writerLength, setWriterLength] = useState('Medium');
  const [writerLang, setWriterLang] = useState('Auto');

  const [codeLang, setCodeLang] = useState('HTML');
  const [codeTab, setCodeTab] = useState<'result' | 'preview'>('result');

  const [appMode, setAppMode] = useState<'web' | 'android'>('web');
  const [appTab, setAppTab] = useState<'preview' | 'code'>('preview');

  const [summaryStyle, setSummaryStyle] = useState('Bullets');
  const [studyLevel, setStudyLevel] = useState('Class 6-10');
  const [emailType, setEmailType] = useState('Email');
  const [emailTone, setEmailTone] = useState('Professional');
  const [fromLang, setFromLang] = useState('Auto');
  const [toLang, setToLang] = useState('Hindi');

  const [searchQuery, setSearchQuery] = useState(String(q || ''));
  const [sources, setSources] = useState<SearchSource[]>([]);

  useEffect(() => {
    if (tool && !prompt) {
      setPrompt('');
    }
  }, [tool, prompt]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const lang = resolveLanguage(settings.language, prompt);
  const code = useMemo(() => extractCode(result), [result]);
  const previewHtml = useMemo(() => {
    if (!code) return null;
    if (looksLikeHtml(code)) return code;
    if (codeLang === 'HTML' || codeLang === 'CSS') {
      return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${codeLang === 'CSS' ? code : ''}</style></head><body>${codeLang === 'CSS' ? '<div class="app">Preview of your CSS</div>' : code}</body></html>`;
    }
    return null;
  }, [code, codeLang]);

  const runText = useCallback(
    async (extraSystem: string) => {
      if (!prompt.trim()) {
        showToast('Write a prompt first.', { tone: 'error' });
        return;
      }
      setBusy(true);
      setError(null);
      setResult('');
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const reply = await chatComplete([{ role: 'user', content: prompt.trim() }], {
          settings,
          extraSystem,
          signal: controller.signal,
        });
        setResult(reply);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof AiError ? err.message : 'Something went wrong. Please try again.');
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setBusy(false);
      }
    },
    [prompt, settings, showToast],
  );

  const generateImage = () => {
    if (!prompt.trim()) {
      showToast('Describe the image you want first.', { tone: 'error' });
      return;
    }
    setImageError(false);
    setImageLoading(true);
    const dimension = RATIOS[ratio];
    const url = buildImageUrl(prompt.trim(), {
      width: dimension.width,
      height: dimension.height,
      style: imageStyle,
      model: settings.imageModel,
      referenceUrl: reference?.dataUri || referenceUrl.trim() || undefined,
    });
    setImageUrl(url);
  };

  const runSearch = useCallback(
    async (query: string) => {
      const text = query.trim();
      if (!text) {
        showToast('Type something to search.', { tone: 'error' });
        return;
      }
      setBusy(true);
      setError(null);
      setResult('');
      setSources([]);
      try {
        const found = await webSearch(text, resolveLanguage(settings.language, text));
        setSources(found);
        if (found.length === 0) {
          setError('No live results were found. Try different keywords.');
          return;
        }
        const answer = await searchAnswer(text, found, settings);
        setResult(answer);
      } catch (err) {
        setError(err instanceof AiError ? err.message : 'Search failed. Check your connection.');
      } finally {
        setBusy(false);
      }
    },
    [settings, showToast],
  );

  useEffect(() => {
    if (tool?.id === 'search' && q) {
      runSearch(String(q));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyResult = async () => {
    await Clipboard.setStringAsync(result);
    setCopied(true);
    showToast('Copied to clipboard', { tone: 'success' });
    setTimeout(() => setCopied(false), 1600);
  };

  const shareResult = async () => {
    const ok = await shareText(tool?.title || 'Shree AI', result);
    showToast(ok ? 'Ready to share' : 'Sharing is not available here', { tone: ok ? 'success' : 'error' });
  };

  const saveToChat = () => {
    if (!result && !imageUrl) return;
    const title = `${tool?.title || 'AI'} • ${truncate(prompt || 'result', 30)}`;
    const convId = createConversation('tool', title);
    appendMessage(convId, {
      id: uid('m'),
      role: 'assistant',
      content: result || prompt || 'Generated image',
      createdAt: Date.now(),
      imageUrl: imageUrl || undefined,
      kind: imageUrl ? 'image' : 'text',
      sources: sources.length ? sources : undefined,
    });
    setActiveId(convId);
    router.push('/chat' as never);
    showToast('Saved to a new chat', { tone: 'success' });
  };

  const pickReference = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast('Photo permission is required.', { tone: 'error' });
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.5,
        base64: true,
      });
      if (!picked.canceled && picked.assets[0]) {
        setReference({
          uri: picked.assets[0].uri,
          dataUri: picked.assets[0].base64 ? `data:image/jpeg;base64,${picked.assets[0].base64}` : undefined,
        });
      }
    } catch {
      showToast('Could not open the photo picker.', { tone: 'error' });
    }
  };

  const downloadImage = async () => {
    if (!imageUrl) return;
    const outcome = await saveImageToDevice(imageUrl, prompt || 'shree-image');
    showToast(outcome.message, { tone: outcome.ok ? 'success' : 'error' });
  };

  const exportCode = async () => {
    const content = code || result;
    if (!content) return;
    const extension = codeLang === 'HTML' ? 'html' : codeLang === 'Python' ? 'py' : codeLang === 'Kotlin' ? 'kt' : 'txt';
    const ok = await exportTextFile(`shree-${tool?.id || 'code'}-${Date.now()}.${extension}`, content);
    showToast(ok ? 'File exported' : 'Export failed', { tone: ok ? 'success' : 'error' });
  };

  if (!tool) {
    return (
      <View style={{ flex: 1 }}>
        <GlowBackground />
        <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>Tool not found</Text>
          <GradientButton title="Go back" onPress={() => router.back()} style={{ marginTop: 16 }} />
        </SafeAreaView>
      </View>
    );
  }

  const Icon = ICONS[tool.icon] || Sparkles;
  const promptPlaceholder = tool.placeholder;

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <GlowBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <IconButton icon={<ArrowLeft size={19} color={colors.text} />} onPress={() => router.back()} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{tool.title}</Text>
            <Text style={{ color: colors.textDim, fontSize: 10.5, fontWeight: '600', marginTop: 1 }}>
              {tool.subtitle}
            </Text>
          </View>
          <StatusPill
            label={tool.category.toUpperCase()}
            tone="primary"
            icon={<Icon size={11} color={colors.primary} />}
          />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {tool.id === 'search' ? (
            <>
              <Card style={{ padding: 14 }}>
                <View style={[styles.searchRow, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                  <Search size={17} color={colors.textDim} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder={promptPlaceholder}
                    placeholderTextColor={colors.textDim}
                    style={{ flex: 1, color: colors.text, fontSize: 14.5 }}
                    onSubmitEditing={() => runSearch(searchQuery)}
                    returnKeyType="search"
                  />
                </View>
                <GradientButton
                  title={busy ? 'Searching…' : 'Search the web'}
                  icon={busy ? undefined : <Globe size={17} color={colors.onPrimary} />}
                  onPress={() => runSearch(searchQuery)}
                  loading={busy}
                  fullWidth
                  style={{ marginTop: 12 }}
                />
                <Text style={{ color: colors.textDim, fontSize: 11, marginTop: 10, lineHeight: 16 }}>
                  Live results from DuckDuckGo and Wikipedia, summarised by Shree with citations.
                </Text>
              </Card>
            </>
          ) : (
            <>
              <Card style={{ padding: 14 }}>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {tool.id === 'image' ? 'Describe your image' : 'What should Shree create?'}
                </Text>
                <TextInput
                  value={prompt}
                  onChangeText={setPrompt}
                  placeholder={promptPlaceholder}
                  placeholderTextColor={colors.textDim}
                  multiline
                  style={[styles.textarea, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
                />

                {tool.id === 'image' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Style</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                      {IMAGE_STYLES.map((style) => (
                        <Chip key={style} label={style} active={imageStyle === style} onPress={() => setImageStyle(style)} />
                      ))}
                    </ScrollView>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Aspect ratio</Text>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      {RATIOS.map((item, index) => (
                        <Chip key={item.label} label={item.label} active={ratio === index} onPress={() => setRatio(index)} />
                      ))}
                    </View>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Reference image (image-to-image)</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                      <Pressable
                        onPress={pickReference}
                        style={[styles.uploadBtn, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
                      >
                        {reference ? (
                          <Image source={{ uri: reference.uri }} style={styles.thumb} />
                        ) : (
                          <ImagePlus size={17} color={colors.primary} />
                        )}
                        <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>
                          {reference ? 'Change' : 'Upload'}
                        </Text>
                      </Pressable>
                      {reference ? (
                        <Pressable onPress={() => setReference(null)} hitSlop={8}>
                          <X size={16} color={colors.textMuted} />
                        </Pressable>
                      ) : null}
                    </View>
                    <TextInput
                      value={referenceUrl}
                      onChangeText={setReferenceUrl}
                      placeholder="…or paste a public image URL"
                      placeholderTextColor={colors.textDim}
                      autoCapitalize="none"
                      style={[styles.smallInput, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
                    />
                    <Text style={{ color: colors.textDim, fontSize: 10.5, marginTop: 6, lineHeight: 15 }}>
                      Image-to-image is used when the generation model supports references. Text-to-image always works.
                    </Text>
                  </>
                ) : null}

                {tool.id === 'writer' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Type</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                      {WRITER_TYPES.map((type) => (
                        <Chip key={type} label={type} active={writerType === type} onPress={() => setWriterType(type)} />
                      ))}
                    </ScrollView>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Length</Text>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      {WRITER_LENGTHS.map((length) => (
                        <Chip key={length} label={length} active={writerLength === length} onPress={() => setWriterLength(length)} />
                      ))}
                    </View>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Language</Text>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      {['Auto', 'हिंदी', 'English'].map((item) => (
                        <Chip key={item} label={item} active={writerLang === item} onPress={() => setWriterLang(item)} />
                      ))}
                    </View>
                  </>
                ) : null}

                {tool.id === 'code' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Language</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                      {CODE_LANGS.map((item) => (
                        <Chip key={item} label={item} active={codeLang === item} onPress={() => setCodeLang(item)} />
                      ))}
                    </ScrollView>
                  </>
                ) : null}

                {tool.id === 'appbuilder' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Build target</Text>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      <Chip label="Web app + preview" active={appMode === 'web'} onPress={() => setAppMode('web')} />
                      <Chip label="Android (Kotlin)" active={appMode === 'android'} onPress={() => setAppMode('android')} />
                    </View>
                  </>
                ) : null}

                {tool.id === 'summarize' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Summary style</Text>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      {SUMMARY_STYLES.map((item) => (
                        <Chip key={item} label={item} active={summaryStyle === item} onPress={() => setSummaryStyle(item)} />
                      ))}
                    </View>
                  </>
                ) : null}

                {tool.id === 'study' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Level</Text>
                    <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
                      {STUDY_LEVELS.map((item) => (
                        <Chip key={item} label={item} active={studyLevel === item} onPress={() => setStudyLevel(item)} />
                      ))}
                    </View>
                  </>
                ) : null}

                {tool.id === 'email' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Format</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                      {EMAIL_TYPES.map((item) => (
                        <Chip key={item} label={item} active={emailType === item} onPress={() => setEmailType(item)} />
                      ))}
                    </ScrollView>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Tone</Text>
                    <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
                      {EMAIL_TONES.map((item) => (
                        <Chip key={item} label={item} active={emailTone === item} onPress={() => setEmailTone(item)} />
                      ))}
                    </View>
                  </>
                ) : null}

                {tool.id === 'translate' ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.label, { color: colors.textMuted }]}>From</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                          {['Auto', 'Hindi', 'English'].map((item) => (
                            <Chip key={item} label={item} active={fromLang === item} onPress={() => setFromLang(item)} />
                          ))}
                        </ScrollView>
                      </View>
                    </View>
                    <Text style={[styles.label, { color: colors.textMuted }]}>To</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                      {TRANSLATE_TARGETS.map((item) => (
                        <Chip key={item} label={item} active={toLang === item} onPress={() => setToLang(item)} />
                      ))}
                    </ScrollView>
                  </>
                ) : null}

                <GradientButton
                  title={busy ? 'Working…' : tool.id === 'image' ? 'Generate image' : 'Generate'}
                  icon={busy ? undefined : tool.id === 'image' ? <Sparkles size={17} color={colors.onPrimary} /> : <Wand2 size={17} color={colors.onPrimary} />}
                  onPress={() => {
                    if (tool.id === 'image') {
                      generateImage();
                      return;
                    }
                    if (tool.id === 'writer') {
                      const lengthRule =
                        writerLength === 'Short'
                          ? 'Keep it under 220 words.'
                          : writerLength === 'Long'
                            ? 'Write 700-1000 words with rich detail and clear structure.'
                            : 'Write around 350-500 words.';
                      const langRule =
                        writerLang === 'हिंदी'
                          ? 'Write in natural Hindi (Devanagari).'
                          : writerLang === 'English'
                            ? 'Write in English.'
                            : 'Write in the language of the prompt.';
                      runText(
                        `You are a world-class ${writerType.toLowerCase()} writer. ${lengthRule} ${langRule} Make it polished, original and emotionally engaging. Do not explain the process — deliver the final piece.`,
                      );
                      return;
                    }
                    if (tool.id === 'code') {
                      runText(
                        `You are a senior ${codeLang} engineer. Produce a complete, production-quality ${codeLang} solution for the request. Put the full code in one fenced code block with the correct language tag, then add at most 4 short notes. For HTML, include CSS and JavaScript in the same file and make it responsive and beautiful.`,
                      );
                      return;
                    }
                    if (tool.id === 'appbuilder') {
                      runText(
                        appMode === 'web'
                          ? 'You are an expert product designer and full-stack engineer. Build a single-file, self-contained HTML app using Tailwind via CDN and vanilla JavaScript. It must look premium, be mobile-first, and every button and interaction must work with real local state. Return exactly one fenced html code block, then 3 short notes. No placeholders.'
                          : 'You are a senior Android engineer. Generate a complete Kotlin + Jetpack Compose starter project for the requested app. Include build.gradle.kts, AndroidManifest.xml, MainActivity.kt, theme files and the main screens with working state. Use separate fenced code blocks with file names as comments. Do not invent fake APIs; use local state or clearly marked TODOs for backend calls.',
                      );
                      return;
                    }
                    if (tool.id === 'summarize') {
                      runText(
                        summaryStyle === 'Short'
                          ? 'Summarise the text in 3-4 crisp sentences.'
                          : summaryStyle === 'Bullets'
                            ? 'Summarise the text as 5-8 clear bullet points, each with a bold key idea.'
                            : 'Summarise the text in well-structured sections with key details, numbers and conclusions.',
                      );
                      return;
                    }
                    if (tool.id === 'study') {
                      runText(
                        `You are a patient teacher. Explain the topic for a ${studyLevel} student. Start with a simple definition, then a step-by-step explanation, a real-life example, and 3 key takeaways. Use the student's language.`,
                      );
                      return;
                    }
                    if (tool.id === 'email') {
                      runText(
                        `Write a ${emailTone.toLowerCase()} ${emailType.toLowerCase()} for the request. Make it ready to send: include a subject line for emails, correct formatting and a natural call to action. Keep it concise and human.`,
                      );
                      return;
                    }
                    if (tool.id === 'translate') {
                      const from = fromLang === 'Auto' ? 'the detected source language' : fromLang;
                      runText(
                        `Translate the user's text from ${from} to ${toLang}. Preserve meaning, tone and formatting. Return only the translation, with no commentary.`,
                      );
                      return;
                    }
                  }}
                  loading={busy && tool.id !== 'image'}
                  fullWidth
                  style={{ marginTop: 14 }}
                />

                {busy && tool.id !== 'image' ? (
                  <Pressable onPress={stop} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 }}>
                    <Square size={11} color={colors.danger} fill={colors.danger} />
                    <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>Stop generating</Text>
                  </Pressable>
                ) : null}
              </Card>
            </>
          )}

          {error ? (
            <Card style={{ marginTop: 14, padding: 14, borderColor: colors.dangerSoft }}>
              <Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{error}</Text>
              {tool.id === 'search' ? (
                <Pressable onPress={() => runSearch(searchQuery)} style={{ marginTop: 8 }}>
                  <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700' }}>Try again</Text>
                </Pressable>
              ) : null}
            </Card>
          ) : null}

          {tool.id === 'image' ? (
            <View style={{ marginTop: 16 }}>
              {imageUrl ? (
                <Card padded={false} style={{ overflow: 'hidden' }}>
                  <View style={{ position: 'relative' }}>
                    <Image
                      key={imageUrl}
                      source={{ uri: imageUrl }}
                      style={{ width: '100%', aspectRatio: RATIOS[ratio].width / RATIOS[ratio].height }}
                      resizeMode="cover"
                      onLoad={() => setImageLoading(false)}
                      onError={() => {
                        setImageLoading(false);
                        setImageError(true);
                      }}
                    />
                    {imageLoading ? (
                      <View style={[StyleSheet.absoluteFill, styles.imageLoader]}>
                        <ActivityIndicator color="#fff" size="large" />
                        <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', marginTop: 10 }}>
                          Painting your idea…
                        </Text>
                        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 4 }}>
                          This can take 10-30 seconds
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={{ padding: 12 }}>
                    <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }} numberOfLines={2}>
                      {prompt}
                    </Text>
                    <Text style={{ color: colors.textDim, fontSize: 10.5, marginTop: 3 }}>
                      {imageStyle} • {RATIOS[ratio].label} • {RATIOS[ratio].width}×{RATIOS[ratio].height}
                    </Text>
                    <View style={styles.imageActions}>
                      <Action icon={<Download size={15} color={colors.text} />} label="Save" onPress={downloadImage} />
                      <Action
                        icon={<Share2 size={15} color={colors.text} />}
                        label="Share"
                        onPress={async () => {
                          const ok = await shareText(prompt || 'Shree AI image', imageUrl);
                          showToast(ok ? 'Ready to share' : 'Sharing unavailable', { tone: ok ? 'success' : 'error' });
                        }}
                      />
                      <Action icon={<RefreshCw size={15} color={colors.text} />} label="Redo" onPress={generateImage} />
                      <Action icon={<Check size={15} color={colors.text} />} label="Save chat" onPress={saveToChat} />
                    </View>
                  </View>
                </Card>
              ) : (
                <View style={[styles.emptyResult, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                  <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
                    <Sparkles size={24} color={colors.primary} />
                  </View>
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 10 }}>
                    Your image will appear here
                  </Text>
                  <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 4, textAlign: 'center' }}>
                    Describe a scene, pick a style and generate.
                  </Text>
                </View>
              )}
              {imageError ? (
                <Text style={{ color: colors.danger, fontSize: 12, marginTop: 8, textAlign: 'center' }}>
                  The image service did not return an image. Tap Redo or change the prompt.
                </Text>
              ) : null}
            </View>
          ) : null}

          {tool.id === 'search' && (result || sources.length > 0 || busy) ? (
            <View style={{ marginTop: 16 }}>
              {busy ? (
                <Card style={{ padding: 16, alignItems: 'center' }}>
                  <WaveBars active bars={7} height={22} />
                  <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 10 }}>
                    Searching the web and reading sources…
                  </Text>
                </Card>
              ) : null}
              {result ? (
                <Card style={{ padding: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Globe size={13} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 }}>
                      LIVE ANSWER
                    </Text>
                  </View>
                  <MarkdownText content={result} selectable />
                  <View style={styles.imageActions}>
                    <Action icon={<Copy size={15} color={colors.text} />} label="Copy" onPress={copyResult} />
                    <Action icon={<Volume2 size={15} color={colors.text} />} label="Listen" onPress={() => speak(result)} />
                    <Action icon={<Check size={15} color={colors.text} />} label="Save chat" onPress={saveToChat} />
                  </View>
                </Card>
              ) : null}
              {sources.length > 0 ? (
                <View style={{ marginTop: 12 }}>
                  <Text style={{ color: colors.textDim, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8, marginBottom: 8 }}>
                    SOURCES
                  </Text>
                  {sources.map((source, index) => (
                    <Pressable
                      key={`${source.url}-${index}`}
                      onPress={() => Linking.openURL(source.url)}
                      style={[styles.sourceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }} numberOfLines={2}>
                          {index + 1}. {source.title}
                        </Text>
                        {source.snippet ? (
                          <Text style={{ color: colors.textDim, fontSize: 11, marginTop: 3 }} numberOfLines={2}>
                            {source.snippet}
                          </Text>
                        ) : null}
                        <Text style={{ color: colors.primary, fontSize: 10, marginTop: 4 }} numberOfLines={1}>
                          {source.url.replace(/^https?:\/\//, '')}
                        </Text>
                      </View>
                      <ExternalLink size={14} color={colors.primary} />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {tool.id !== 'image' && tool.id !== 'search' && result ? (
            <Card style={{ marginTop: 16, padding: 16 }}>
              {tool.id === 'code' || tool.id === 'appbuilder' ? (
                <>
                  <View style={styles.segment}>
                    <SegmentButton
                      label={tool.id === 'appbuilder' ? 'Preview' : 'Result'}
                      active={(tool.id === 'appbuilder' ? appTab === 'preview' : codeTab === 'result')}
                      onPress={() => (tool.id === 'appbuilder' ? setAppTab('preview') : setCodeTab('result'))}
                    />
                    <SegmentButton
                      label={tool.id === 'appbuilder' ? 'Code' : 'Preview'}
                      active={(tool.id === 'appbuilder' ? appTab === 'code' : codeTab === 'preview')}
                      onPress={() => (tool.id === 'appbuilder' ? setAppTab('code') : setCodeTab('preview'))}
                    />
                  </View>
                  {tool.id === 'code' && codeTab === 'preview' ? (
                    previewHtml ? (
                      <HtmlPreview html={previewHtml} height={380} />
                    ) : (
                      <View style={[styles.emptyResult, { borderColor: colors.border }]}>
                        <Play size={22} color={colors.primary} />
                        <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 8, textAlign: 'center' }}>
                          Live preview is available for HTML, CSS and JavaScript output.
                        </Text>
                      </View>
                    )
                  ) : tool.id === 'appbuilder' && appTab === 'preview' ? (
                    appMode === 'web' && previewHtml ? (
                      <HtmlPreview html={previewHtml} height={420} />
                    ) : (
                      <View style={[styles.emptyResult, { borderColor: colors.border }]}>
                        <Zap size={22} color={colors.primary} />
                        <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 8, textAlign: 'center' }}>
                          {appMode === 'android'
                            ? 'Android code is shown in the Code tab. Build it in Android Studio using the export.'
                            : 'Generate a web app to see the live preview.'}
                        </Text>
                      </View>
                    )
                  ) : (
                    <MarkdownText content={result} selectable />
                  )}
                  <View style={styles.imageActions}>
                    <Action
                      icon={copied ? <Check size={15} color={colors.success} /> : <Copy size={15} color={colors.text} />}
                      label={copied ? 'Copied' : 'Copy'}
                      onPress={copyResult}
                    />
                    <Action icon={<Download size={15} color={colors.text} />} label="Export" onPress={exportCode} />
                    <Action icon={<Share2 size={15} color={colors.text} />} label="Share" onPress={shareResult} />
                    <Action icon={<Check size={15} color={colors.text} />} label="Save chat" onPress={saveToChat} />
                  </View>
                </>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <Icon size={13} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 }}>
                      RESULT
                    </Text>
                  </View>
                  <MarkdownText content={result} selectable />
                  <View style={styles.imageActions}>
                    <Action
                      icon={copied ? <Check size={15} color={colors.success} /> : <Copy size={15} color={colors.text} />}
                      label={copied ? 'Copied' : 'Copy'}
                      onPress={copyResult}
                    />
                    <Action icon={<Volume2 size={15} color={colors.text} />} label="Listen" onPress={() => speak(result)} />
                    <Action icon={<Share2 size={15} color={colors.text} />} label="Share" onPress={shareResult} />
                    <Action icon={<Check size={15} color={colors.text} />} label="Save chat" onPress={saveToChat} />
                  </View>
                </>
              )}
            </Card>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Action({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: colors.surfaceAlt, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {icon}
      <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.segmentBtn,
        { backgroundColor: active ? colors.primary : 'transparent' },
      ]}
    >
      <Text style={{ color: active ? colors.onPrimary : colors.textMuted, fontSize: 12.5, fontWeight: '700' }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 4,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 7,
    letterSpacing: 0.2,
  },
  textarea: {
    minHeight: 96,
    maxHeight: 180,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 14.5,
    lineHeight: 21,
    textAlignVertical: 'top',
  },
  smallInput: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontSize: 12.5,
    marginTop: 8,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  thumb: {
    width: 28,
    height: 28,
    borderRadius: 7,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
  },
  imageLoader: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8,5,2,0.55)',
  },
  imageActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  emptyResult: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: 'rgba(127,127,127,0.12)',
    borderRadius: 12,
    padding: 3,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 7,
  },
});
