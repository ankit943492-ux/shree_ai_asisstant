import { Platform } from 'react-native';
import { requireNativeModule } from 'expo-modules-core';

export interface WakePhrasePayload {
  phrase: string;
}

interface NativeWakeWord {
  start(options: {
    phrases?: string[];
    locale?: string;
    deepLink?: string;
  }): Promise<boolean> | boolean;
  stop(): Promise<boolean> | boolean;
  isRunning(): Promise<boolean> | boolean;
  addListener(
    event: 'onWake',
    listener: (payload: WakePhrasePayload) => void,
  ): { remove: () => void };
}

let native: NativeWakeWord | null = null;
if (Platform.OS === 'android') {
  try {
    native = requireNativeModule('WakeWord') as NativeWakeWord;
  } catch {
    native = null;
  }
}

/** True only in a native Android build that includes the wake-word module. */
export const wakeWordAvailable = native != null;

/** Wake phrases accepted in Hindi, English and Hinglish. */
export const DEFAULT_WAKE_PHRASES = [
  'hey shree',
  'hey shri',
  'hey sri',
  'hi shree',
  'ok shree',
  'oye shree',
  'श्री',
  'अरे श्री',
];

/**
 * In-app wake phrase matcher (works everywhere, including web and Expo Go).
 * Requires the "hey/hi/ok/oye/are" or Hindi prefix so similar-sounding words and
 * background chatter do not trigger it, except for the standalone Devanagari "श्री".
 */
const WAKE_PATTERN =
  /\b(?:hey|hay|hai|hi|hello|ok|okay|oye|are|अरे|ओके|हे)\s*(?:shree|shri|sri|siri|श्री)(?:\s*(?:ai|ए\s*आई))?\b/i;

export function isWakePhrase(text: string): boolean {
  if (!text) return false;
  if (/श्री/.test(text)) return true;
  return WAKE_PATTERN.test(text);
}

/** Remove the wake phrase from an utterance, leaving the actual command. */
export function stripWakePhrase(text: string): string {
  return text
    .replace(WAKE_PATTERN, ' ')
    .replace(/श्री/g, ' ')
    .replace(/^[\s,!.\-–—]+/, '')

    .replace(/\s+/g, ' ')
    .trim();
}

/** Stop/quiet-down commands for the speaking state. */
export function isStopCommand(text: string): boolean {
  return /\b(stop|stop talking|shut up|quiet|silence|cancel|ruko|ruk jao|chup|band karo|बंद करो|रुको|चुप)\b/i.test(
    text,
  );
}

export async function startWakeWord(options: {
  locale?: string;
  phrases?: string[];
} = {}): Promise<boolean> {
  if (!native) {
    throw new Error(
      'Background wake word needs the SHREE AI Android development build. It is not available in Expo Go or the web preview.',
    );
  }
  const result = await native.start({
    phrases: options.phrases ?? DEFAULT_WAKE_PHRASES,
    locale: options.locale ?? 'en-IN',
    deepLink: 'shreeai://voice?wake=1',
  });
  return result !== false;
}

export async function stopWakeWord(): Promise<void> {
  if (native) await native.stop();
}

export async function isWakeWordRunning(): Promise<boolean> {
  if (!native) return false;
  const running = await native.isRunning();
  return running === true;
}

export function onWakeWord(
  listener: (payload: WakePhrasePayload) => void,
): { remove: () => void } {
  if (!native) return { remove: () => undefined };
  return native.addListener('onWake', listener);
}
