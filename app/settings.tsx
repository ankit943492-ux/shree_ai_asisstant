import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  KeyRound,
  Lock,
  Mic,
  Moon,
  Palette,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react-native';
import { Screen, Card, GradientButton, IconButton, Chip, Divider, SectionHeader, StatusPill } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useTheme, useUI } from '@/context/UIProvider';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { testConnection } from '@/lib/ai';
import { clearAllStorage } from '@/lib/storage';
import {
  isWakeWordRunning,
  onWakeWord,
  startWakeWord,
  stopWakeWord,
  wakeWordAvailable,
} from '@/lib/wakeWord';
import { spacing } from '@/constants/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { showToast, confirm } = useUI();
  const { settings, updateSettings, resetAll, conversations } = useApp();
  const voice = useVoiceInput();

  const [name, setName] = useState(settings.userName);
  const [model, setModel] = useState(settings.model);
  const [base, setBase] = useState(settings.apiBase);
  const [key, setKey] = useState(settings.apiKey);
  const [testing, setTesting] = useState(false);
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [wakeRunning, setWakeRunning] = useState(false);
  const [wakeBusy, setWakeBusy] = useState(false);

  useEffect(() => {
    isWakeWordRunning().then(setWakeRunning).catch(() => undefined);
  }, []);

  useEffect(() => {
    const sub = onWakeWord(() => {
      showToast('“Hey Shree” detected — opening voice…', { tone: 'success' });
    });
    return () => sub.remove();
  }, [showToast]);

  useEffect(() => {
    setName(settings.userName);
  }, [settings.userName]);

  const saveName = () => {
    updateSettings({ userName: name.trim() });
  };

  const requestMic = async () => {
    const granted = await voice.requestPermission();
    setMicGranted(granted);
    showToast(granted ? 'Microphone ready' : 'Microphone permission denied', {
      tone: granted ? 'success' : 'error',
    });
  };

  const requestPhotos = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    showToast(permission.granted ? 'Photo access granted' : 'Photo access denied', {
      tone: permission.granted ? 'success' : 'error',
    });
  };

  const requestNotifications = async () => {
    try {
      const permission = await Notifications.requestPermissionsAsync();
      showToast(permission.granted ? 'Notifications enabled' : 'Notifications denied', {
        tone: permission.granted ? 'success' : 'error',
      });
    } catch {
      showToast('Notifications are not available on this platform.', { tone: 'error' });
    }
  };

  const toggleBackgroundWake = async () => {
    if (wakeBusy) return;
    setWakeBusy(true);
    try {
      if (wakeRunning) {
        await stopWakeWord();
        setWakeRunning(false);
        updateSettings({ wakeWordEnabled: false });
        showToast('Background wake word off');
        return;
      }

      const granted = await voice.requestPermission();
      setMicGranted(granted);
      if (!granted) {
        showToast('Microphone permission is required for the wake word.', { tone: 'error' });
        return;
      }

      if (!wakeWordAvailable) {
        updateSettings({ wakeWordEnabled: true });
        showToast(
          'In-app “Hey Shree” is on. Screen-off background listening requires the SHREE AI Android development build.',
          { tone: 'info', duration: 5000 },
        );
        return;
      }

      try {
        await Notifications.requestPermissionsAsync();
      } catch {
        // notification permission is optional for the service prompt
      }

      await startWakeWord({ locale: settings.language === 'hi' ? 'hi-IN' : 'en-IN' });
      updateSettings({ wakeWordEnabled: true });
      setWakeRunning(true);
      showToast('Always-ready: say “Hey Shree” even with the screen off.', { tone: 'success' });
    } catch (err: any) {
      showToast(err?.message || 'Could not start background listening.', { tone: 'error', duration: 5000 });
    } finally {
      setWakeBusy(false);
    }
  };

  const runTest = async () => {
    setTesting(true);
    updateSettings({ model: model.trim() || 'openai', apiBase: base.trim(), apiKey: key.trim() });
    try {
      const reply = await testConnection({
        ...settings,
        model: model.trim() || 'openai',
        apiBase: base.trim(),
        apiKey: key.trim(),
      });
      showToast(`Connected: ${reply.slice(0, 40)}`, { tone: 'success' });
    } catch (err: any) {
      showToast(err?.message || 'Connection failed', { tone: 'error', duration: 4000 });
    } finally {
      setTesting(false);
    }
  };

  const clearEverything = async () => {
    const ok = await confirm({
      title: 'Delete all data?',
      message: `This removes ${conversations.length} conversations, settings and saved API keys from this device.`,
      confirmLabel: 'Delete everything',
      destructive: true,
    });
    if (!ok) return;
    await clearAllStorage();
    resetAll();
    showToast('All local data cleared');
  };

  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Screen scroll>
        <View style={styles.header}>
          <IconButton icon={<ArrowLeft size={19} color={colors.text} />} onPress={() => router.back()} />
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginLeft: 10 }}>Settings</Text>
        </View>

        <Card style={{ marginTop: 16, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '900' }}>
                {(settings.userName || 'S').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>
                {settings.userName || 'Your profile'}
              </Text>
              <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 2 }}>
                Personalise how Shree greets you
              </Text>
            </View>
            <StatusPill label="LOCAL" tone="primary" icon={<Lock size={10} color={colors.primary} />} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              onBlur={saveName}
              onSubmitEditing={saveName}
              placeholder="Your name"
              placeholderTextColor={colors.textDim}
              style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
            />
            <Pressable
              onPress={saveName}
              style={[styles.smallBtn, { backgroundColor: colors.primary }]}
            >
              <Check size={17} color={colors.onPrimary} />
            </Pressable>
          </View>
        </Card>

        <SectionHeader title="Appearance" subtitle="Make Shree feel like yours" />
        <Card>
          <Row icon={<Palette size={17} color={colors.primary} />} title="Theme" subtitle="Dark is recommended for OLED screens">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip
                label="Dark"
                active={settings.theme === 'dark'}
                icon={<Moon size={12} color={settings.theme === 'dark' ? colors.onPrimary : colors.textMuted} />}
                onPress={() => updateSettings({ theme: 'dark' })}
              />
              <Chip
                label="Light"
                active={settings.theme === 'light'}
                icon={<Sun size={12} color={settings.theme === 'light' ? colors.onPrimary : colors.textMuted} />}
                onPress={() => updateSettings({ theme: 'light' })}
              />
            </View>
          </Row>
          <Divider />
          <Row icon={<Sparkles size={17} color={colors.primary} />} title="Reply language" subtitle="Auto mirrors your message">
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {(['auto', 'hi', 'en', 'hinglish'] as const).map((item) => (
                <Chip
                  key={item}
                  label={item === 'auto' ? 'Auto' : item === 'hi' ? 'हिंदी' : item === 'en' ? 'English' : 'Hinglish'}
                  active={settings.language === item}
                  onPress={() => updateSettings({ language: item })}
                />
              ))}
            </View>
          </Row>
        </Card>

        <SectionHeader title="Voice" subtitle="Call experience and spoken replies" />
        <Card>
          <Row icon={<Volume2 size={17} color={colors.primary} />} title="Voice gender" subtitle="Uses installed system voices">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip label="Female" active={settings.voiceGender === 'female'} onPress={() => updateSettings({ voiceGender: 'female' })} />
              <Chip label="Male" active={settings.voiceGender === 'male'} onPress={() => updateSettings({ voiceGender: 'male' })} />
            </View>
          </Row>
          <Divider />
          <Row icon={<Zap size={17} color={colors.primary} />} title="Speaking speed" subtitle={`${settings.voiceRate.toFixed(1)}×`}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip label="Slower" onPress={() => updateSettings({ voiceRate: Math.max(0.6, Math.round((settings.voiceRate - 0.1) * 10) / 10) })} />
              <Chip label="Faster" onPress={() => updateSettings({ voiceRate: Math.min(1.5, Math.round((settings.voiceRate + 0.1) * 10) / 10) })} />
            </View>
          </Row>
          <Divider />
          <ToggleRow
            title="Speak replies automatically"
            subtitle="Shree reads answers out loud in chat"
            value={settings.autoSpeak}
            onChange={(value) => updateSettings({ autoSpeak: value })}
          />
          <Divider />
          <ToggleRow
            title="Hands-free voice call"
            subtitle="Restart listening after every reply"
            value={settings.continuousVoice}
            onChange={(value) => updateSettings({ continuousVoice: value })}
          />
        </Card>

        <SectionHeader title="AI Engine" subtitle="Free by default — add your own key for more power" />
        <Card>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Free model" active={settings.provider === 'free'} onPress={() => updateSettings({ provider: 'free' })} />
            <Chip label="Custom API" active={settings.provider === 'custom'} onPress={() => updateSettings({ provider: 'custom' })} />
          </View>

          {settings.provider === 'free' ? (
            <View style={[styles.note, { backgroundColor: colors.primarySoft }]}>
              <Server size={15} color={colors.primary} />
              <Text style={{ color: colors.textMuted, fontSize: 11.5, lineHeight: 17, flex: 1 }}>
                Shree uses a free, real AI endpoint with no key required. Responses are generated live.
                For vision, higher limits or your own model, switch to Custom API.
              </Text>
            </View>
          ) : (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={{ color: colors.textMuted, fontSize: 11.5, fontWeight: '700' }}>API base URL</Text>
              <TextInput
                value={base}
                onChangeText={setBase}
                placeholder="https://api.openai.com/v1"
                placeholderTextColor={colors.textDim}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
              />
              <Text style={{ color: colors.textMuted, fontSize: 11.5, fontWeight: '700' }}>Model</Text>
              <TextInput
                value={model}
                onChangeText={setModel}
                placeholder="gpt-4o-mini"
                placeholderTextColor={colors.textDim}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
              />
              <Text style={{ color: colors.textMuted, fontSize: 11.5, fontWeight: '700' }}>API key</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <KeyRound size={15} color={colors.textDim} />
                <TextInput
                  value={key}
                  onChangeText={setKey}
                  placeholder="sk-…"
                  placeholderTextColor={colors.textDim}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.input, { flex: 1, color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
                />
              </View>
              <Text style={{ color: colors.textDim, fontSize: 10.5, lineHeight: 15 }}>
                The key is stored only on this device and sent directly to your provider. For production,
                route requests through your own secure backend.
              </Text>
              <GradientButton
                title={testing ? 'Testing…' : 'Save & test connection'}
                onPress={runTest}
                loading={testing}
                fullWidth
                style={{ marginTop: 4 }}
              />
            </View>
          )}
          <View style={{ marginTop: 12 }}>
            <Text style={{ color: colors.textMuted, fontSize: 11.5, fontWeight: '700', marginBottom: 6 }}>
              Image model
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['flux', 'turbo'].map((item) => (
                <Chip key={item} label={item} active={settings.imageModel === item} onPress={() => updateSettings({ imageModel: item })} />
              ))}
            </View>
          </View>
        </Card>

        <SectionHeader title="Wake word" subtitle="Hands-free “Hey Shree” activation" />
        <Card>
          <Row
            icon={<Mic size={17} color={colors.primary} />}
            title="Always-ready listening"
            subtitle={
              wakeRunning
                ? 'On — say “Hey Shree” even with the screen off'
                : wakeWordAvailable
                  ? 'Off — enable to listen in the background'
                  : 'In-app only on this build'
            }
          >
            <Switch
              value={wakeRunning}
              onValueChange={toggleBackgroundWake}
              disabled={wakeBusy}
              trackColor={{ false: colors.surfaceRaised, true: colors.primarySoft }}
              thumbColor={wakeRunning ? colors.primary : colors.textDim}
            />
          </Row>
          <Divider />
          <View style={[styles.note, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 18 }}>
              {wakeWordAvailable
                ? 'While enabled, a persistent “SHREE AI is listening” notification is shown, as Android requires for microphone access. The service stops when you switch this off. Audio is only used on-device to match the wake phrase — it is never recorded, stored or uploaded.'
                : 'Screen-off “Hey Shree” listening requires the SHREE AI Android development build (Expo Go and the web preview cannot run a background service). Inside the app, the voice screen already listens for “Hey Shree” while it is open.'}
            </Text>
          </View>
          <Divider />
          <View style={[styles.note, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 18 }}>
              Android 10–16 restrict background microphone and battery use. If wake word stops after a
              while, open system settings and set SHREE AI to “Unrestricted” battery usage.
            </Text>
          </View>
        </Card>

        <SectionHeader title="Permissions" subtitle="Only requested when a feature needs them" />
        <Card>
          <Row icon={<Mic size={17} color={colors.primary} />} title="Microphone" subtitle="Voice chat, calls and wake word">
            <Pressable onPress={requestMic} style={[styles.permissionBtn, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '800' }}>
                {micGranted === true ? 'Granted' : 'Allow'}
              </Text>
            </Pressable>
          </Row>
          <Divider />
          <Row icon={<Smartphone size={17} color={colors.primary} />} title="Photos" subtitle="Attach and save images">
            <Pressable onPress={requestPhotos} style={[styles.permissionBtn, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '800' }}>Allow</Text>
            </Pressable>
          </Row>
          <Divider />
          <Row icon={<ShieldCheck size={17} color={colors.primary} />} title="Notifications" subtitle="Reminders and call shortcuts">
            <Pressable onPress={requestNotifications} style={[styles.permissionBtn, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '800' }}>Allow</Text>
            </Pressable>
          </Row>
        </Card>

        <SectionHeader title="Privacy & safety" />
        <Card>
          {[
            'Shree never records audio in the background. The microphone is active only on the voice screen or while you hold the mic button.',
            'Calls, messages, alarms and other sensitive actions always ask for confirmation first.',
            'Wi-Fi, Bluetooth and volume toggles open the official Android settings because Android blocks apps from changing them silently.',
            'API keys and conversations stay on this device. Nothing is uploaded to Shree servers — there are none.',
          ].map((item) => (
            <View key={item} style={styles.privacyRow}>
              <Check size={13} color={colors.success} style={{ marginTop: 2 }} />
              <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 18, flex: 1 }}>{item}</Text>
            </View>
          ))}
        </Card>

        <SectionHeader title="Data" />
        <Card>
          <Pressable onPress={clearEverything} style={styles.dangerRow}>
            <Trash2 size={17} color={colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.danger, fontSize: 14, fontWeight: '700' }}>Delete all local data</Text>
              <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 2 }}>
                {conversations.length} conversations and all settings
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textDim} />
          </Pressable>
        </Card>

        <SectionHeader title="About" />
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: 8 }}>
            <View style={[styles.logo, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontSize: 22, fontWeight: '900' }}>श्री</Text>
            </View>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '900', marginTop: 10 }}>
              SHREE AI ASSISTANT
            </Text>
            <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 3 }}>Version {version}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 11.5, textAlign: 'center', lineHeight: 18, marginTop: 10 }}>
              Your personal AI assistant for conversation, creation and Android control. Built with a real
              AI model, live search, speech recognition and Android intents.
            </Text>
          </View>
          <View style={[styles.buildNote, { borderTopColor: colors.border }]}>
            <Smartphone size={15} color={colors.primary} />
            <Text style={{ color: colors.textDim, fontSize: 10.5, lineHeight: 16, flex: 1 }}>
              Android APK: run <Text style={{ color: colors.textMuted, fontWeight: '700' }}>eas build -p android --profile preview</Text> or
              build in Android Studio after prebuild. System-level restrictions are handled with official
              settings screens, never bypassed.
            </Text>
          </View>
        </Card>

        <View style={{ height: 40 }} />
      </Screen>
    </View>
  );
}

function Row({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '700' }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.textDim, fontSize: 10.5, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '700' }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.textDim, fontSize: 10.5, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surfaceRaised, true: colors.primary }}
        thumbColor={Platform.OS === 'android' ? '#fff' : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  smallBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 9,
    flexWrap: 'wrap',
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginTop: 12,
  },
  privacyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 4,
  },
  logo: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buildNote: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 12,
  },
});
