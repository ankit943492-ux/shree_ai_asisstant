import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

export interface ListenOptions {
  lang?: 'hi-IN' | 'en-US' | 'en-IN';
  autoRestart?: boolean;
  onFinal: (text: string) => void;
  onPartial?: (text: string) => void;
  onEnd?: () => void;
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone permission was denied. Enable it in system settings.',
  'service-not-allowed': 'Speech recognition is not available on this device.',
  'no-speech': 'I did not hear anything. Tap the mic and try again.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs an internet connection.',
  aborted: '',
  'language-not-supported': 'This recognition language is not installed.',
};

export function useVoiceInput() {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const activeRef = useRef(false);
  const restartRef = useRef(false);
  const langRef = useRef<'hi-IN' | 'en-US' | 'en-IN'>('en-US');
  const onFinalRef = useRef<(text: string) => void>(() => undefined);
  const onPartialRef = useRef<((text: string) => void) | undefined>(undefined);
  const onEndRef = useRef<(() => void) | undefined>(undefined);
  const restartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const launch = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.start({
        lang: langRef.current,
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
        addsPunctuation: false,
        contextualStrings: ['Shree', 'श्री', 'YouTube', 'WhatsApp', 'kholo', 'alarm', 'flashlight'],
      });
    } catch {
      setListening(false);
    }
  }, []);

  useSpeechRecognitionEvent('start', () => {
    setListening(true);
  });

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results?.[0]?.transcript?.trim();
    if (!transcript) return;
    if (event.isFinal) {
      setPartial('');
      onFinalRef.current(transcript);
    } else {
      setPartial(transcript);
      onPartialRef.current?.(transcript);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    const message = ERROR_MESSAGES[event.error] ?? `Speech error: ${event.error}`;
    if (message) setError(message);
    setListening(false);
    if (event.error === 'no-speech' && restartRef.current && activeRef.current) {
      restartTimer.current = setTimeout(launch, 500);
    }
  });

  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    if (restartRef.current && activeRef.current) {
      if (restartTimer.current) clearTimeout(restartTimer.current);
      restartTimer.current = setTimeout(launch, 450);
    } else {
      onEndRef.current?.();
    }
  });

  const stop = useCallback(() => {
    activeRef.current = false;
    restartRef.current = false;
    if (restartTimer.current) clearTimeout(restartTimer.current);
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  const abort = useCallback(() => {
    activeRef.current = false;
    restartRef.current = false;
    if (restartTimer.current) clearTimeout(restartTimer.current);
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  const start = useCallback(
    async (options: ListenOptions): Promise<boolean> => {
      setError(null);
      try {
        const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!permission.granted) {
          setError('Microphone permission is required to talk with Shree.');
          return false;
        }
      } catch {
        // web auto-requests
      }
      onFinalRef.current = options.onFinal;
      onPartialRef.current = options.onPartial;
      onEndRef.current = options.onEnd;
      langRef.current = options.lang ?? 'en-US';
      restartRef.current = !!options.autoRestart;
      activeRef.current = true;
      launch();
      return true;
    },
    [launch],
  );

  useEffect(() => {
    return () => {
      if (restartTimer.current) clearTimeout(restartTimer.current);
      activeRef.current = false;
      restartRef.current = false;
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError('Microphone permission is required to talk with Shree.');
        return false;
      }
      return true;
    } catch {
      return true;
    }
  }, []);

  return { start, stop, abort, requestPermission, listening, partial, error, setError };
}
