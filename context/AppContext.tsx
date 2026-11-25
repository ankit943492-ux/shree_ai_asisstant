import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChatMessage, Conversation, Settings, defaultSettings } from '@/lib/types';
import { loadConversations, loadSettings, saveConversations, saveSettings } from '@/lib/storage';
import { uid } from '@/lib/utils';

interface AppContextValue {
  ready: boolean;
  conversations: Conversation[];
  settings: Settings;
  activeId: string | null;
  active: Conversation | null;
  setActiveId: (id: string | null) => void;
  createConversation: (mode?: Conversation['mode'], title?: string) => string;
  appendMessage: (conversationId: string, message: ChatMessage) => void;
  updateMessage: (conversationId: string, messageId: string, patch: Partial<ChatMessage>) => void;
  removeMessage: (conversationId: string, messageId: string) => void;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  clearConversations: () => void;
  togglePin: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [activeId, setActiveId] = useState<string | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedConversations, storedSettings] = await Promise.all([
        loadConversations(),
        loadSettings(),
      ]);
      if (cancelled) return;
      setConversations(storedConversations);
      setSettings(storedSettings);
      setReady(true);
      hydrated.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    if (!hydrated.current) return;
    saveSettings(settings);
  }, [settings]);

  const createConversation = useCallback(
    (mode: Conversation['mode'] = 'chat', title = 'New chat') => {
      const id = uid('conv');
      const now = Date.now();
      const conversation: Conversation = {
        id,
        title,
        messages: [],
        createdAt: now,
        updatedAt: now,
        mode,
      };
      setConversations((prev) => [conversation, ...prev]);
      setActiveId(id);
      return id;
    },
    [],
  );

  const appendMessage = useCallback((conversationId: string, message: ChatMessage) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              messages: [...conv.messages, message],
              updatedAt: Date.now(),
              title:
                conv.messages.length === 0 && message.role === 'user'
                  ? message.content.replace(/\s+/g, ' ').trim().slice(0, 48) || conv.title
                  : conv.title,
            }
          : conv,
      ),
    );
  }, []);

  const updateMessage = useCallback(
    (conversationId: string, messageId: string, patch: Partial<ChatMessage>) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                updatedAt: Date.now(),
                messages: conv.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
              }
            : conv,
        ),
      );
    },
    [],
  );

  const removeMessage = useCallback((conversationId: string, messageId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? { ...conv, messages: conv.messages.filter((m) => m.id !== messageId) }
          : conv,
      ),
    );
  }, []);

  const renameConversation = useCallback((id: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setConversations((prev) => prev.map((conv) => (conv.id === id ? { ...conv, title: clean } : conv)));
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((conv) => conv.id !== id));
      setActiveId((current) => (current === id ? null : current));
    },
    [],
  );

  const clearConversations = useCallback(() => {
    setConversations([]);
    setActiveId(null);
  }, []);

  const togglePin = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, pinned: !conv.pinned } : conv)),
    );
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAll = useCallback(() => {
    setConversations([]);
    setSettings(defaultSettings);
    setActiveId(null);
  }, []);

  const active = useMemo(
    () => conversations.find((conv) => conv.id === activeId) ?? null,
    [conversations, activeId],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      conversations,
      settings,
      activeId,
      active,
      setActiveId,
      createConversation,
      appendMessage,
      updateMessage,
      removeMessage,
      renameConversation,
      deleteConversation,
      clearConversations,
      togglePin,
      updateSettings,
      resetAll,
    }),
    [
      ready,
      conversations,
      settings,
      activeId,
      active,
      createConversation,
      appendMessage,
      updateMessage,
      removeMessage,
      renameConversation,
      deleteConversation,
      clearConversations,
      togglePin,
      updateSettings,
      resetAll,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
