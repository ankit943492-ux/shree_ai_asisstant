import { useCallback, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import { useApp } from '@/context/AppContext';
import { resolveLanguage, stripMarkdown } from '@/lib/utils';

const FEMALE_HINTS = ['female', 'woman', 'samantha', 'karen', 'moira', 'tessa', 'fiona', 'zira', 'aria', 'jenny', 'neerja', 'heera', 'swara', 'kalpana'];
const MALE_HINTS = ['male', 'man', 'daniel', 'alex', 'rishi', 'ravi', 'hemant', 'madhur', 'david', 'guy', 'arun'];

export function useSpeech() {
  const { settings } = useApp();
  const [speaking, setSpeaking] = useState(false);
  const voicesRef = useRef<Speech.Voice[]>([]);
  const speakIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    Speech.getAvailableVoicesAsync()
      .then((voices) => {
        if (active) voicesRef.current = voices;
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const pickVoice = useCallback(
    (text: string): { language: string; voice?: string } => {
      const lang = resolveLanguage(settings.language, text);
      const prefix = lang === 'hi' ? 'hi' : 'en';
      const voices = voicesRef.current.filter((v) =>
        (v.language || '').toLowerCase().startsWith(prefix),
      );
      const hints = settings.voiceGender === 'female' ? FEMALE_HINTS : MALE_HINTS;
      const match = voices.find((v) =>
        hints.some((hint) => `${v.name} ${v.identifier}`.toLowerCase().includes(hint)),
      );
      return {
        language: lang === 'hi' ? 'hi-IN' : 'en-IN',
        voice: (match || voices[0])?.identifier,
      };
    },
    [settings.language, settings.voiceGender],
  );

  const stop = useCallback(async () => {
    speakIdRef.current += 1;
    try {
      await Speech.stop();
    } catch {
      // ignore
    }
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    async (
      text: string,
      options?: { onDone?: () => void; onStart?: () => void; rate?: number },
    ) => {
      const clean = stripMarkdown(text).slice(0, 3200);
      if (!clean.trim()) {
        options?.onDone?.();
        return;
      }
      speakIdRef.current += 1;
      const myId = speakIdRef.current;
      try {
        await Speech.stop();
      } catch {
        // ignore
      }
      const { language, voice } = pickVoice(text);
      const pitchBase = settings.voiceGender === 'female' ? 1.08 : 0.88;
      setSpeaking(true);
      options?.onStart?.();
      Speech.speak(clean, {
        language,
        voice,
        rate: options?.rate ?? settings.voiceRate,
        pitch: pitchBase,
        onDone: () => {
          if (myId !== speakIdRef.current) return;
          setSpeaking(false);
          options?.onDone?.();
        },
        onStopped: () => {
          if (myId !== speakIdRef.current) return;
          setSpeaking(false);
          options?.onDone?.();
        },
        onError: () => {
          if (myId !== speakIdRef.current) return;
          setSpeaking(false);
          options?.onDone?.();
        },
      });
    },
    [pickVoice, settings.voiceGender, settings.voiceRate],
  );

  return { speak, stop, speaking };
}
