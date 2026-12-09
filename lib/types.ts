export type Language = 'auto' | 'hi' | 'en' | 'hinglish';

export type MessageKind = 'text' | 'image' | 'code' | 'search' | 'command';

export interface SearchSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  kind?: MessageKind;
  imageUrl?: string;
  sources?: SearchSource[];
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  mode?: 'chat' | 'voice' | 'tool';
}

export type ProviderId = 'free' | 'custom';

export interface Settings {
  userName: string;
  theme: 'dark' | 'light';
  language: Language;
  voiceGender: 'female' | 'male';
  voiceRate: number;
  voicePitch: number;
  continuousVoice: boolean;
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
  provider: ProviderId;
  apiBase: string;
  apiKey: string;
  model: string;
  imageModel: string;
}

export const defaultSettings: Settings = {
  userName: '',
  theme: 'dark',
  language: 'auto',
  voiceGender: 'female',
  voiceRate: 0.95,
  voicePitch: 1.05,
  continuousVoice: true,
  autoSpeak: true,
  wakeWordEnabled: false,
  provider: 'free',
  apiBase: '',
  apiKey: '',
  model: 'openai',
  imageModel: 'flux',
};
