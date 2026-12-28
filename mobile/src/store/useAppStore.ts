import { create } from 'zustand';
import type { ChatMessage, UserSession } from '../types';

interface PendingMessage {
  chatId: string;
  clientTempId: string;
  text: string;
}

interface AppState {
  user: UserSession | null;
  darkMode: boolean;
  activeChatId: string | null;
  typingByChat: Record<string, boolean>;
  pendingQueue: PendingMessage[];
  setUser: (user: UserSession | null) => void;
  setDarkMode: (darkMode: boolean) => void;
  toggleDarkMode: () => void;
  setActiveChatId: (chatId: string | null) => void;
  setChatTyping: (chatId: string, typing: boolean) => void;
  enqueuePending: (msg: PendingMessage) => void;
  dequeuePending: (clientTempId: string) => void;
  resetSession: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  darkMode: false,
  activeChatId: null,
  typingByChat: {},
  pendingQueue: [],
  setUser: (user) => set({ user }),
  setDarkMode: (darkMode) => set({ darkMode }),
  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
  setActiveChatId: (activeChatId) => set({ activeChatId }),
  setChatTyping: (chatId, typing) =>
    set((s) => ({ typingByChat: { ...s.typingByChat, [chatId]: typing } })),
  enqueuePending: (msg) =>
    set((s) =>
      s.pendingQueue.some((p) => p.clientTempId === msg.clientTempId)
        ? s
        : { pendingQueue: [...s.pendingQueue, msg] },
    ),
  dequeuePending: (clientTempId) =>
    set((s) => ({
      pendingQueue: s.pendingQueue.filter((p) => p.clientTempId !== clientTempId),
    })),
  resetSession: () =>
    set({
      user: null,
      activeChatId: null,
      typingByChat: {},
      pendingQueue: [],
    }),
}));

export function mergeIncomingMessage(
  existing: ChatMessage[],
  incoming: ChatMessage & { clientTempId?: string },
): ChatMessage[] {
  if (existing.some((m) => m.id === incoming.id)) return existing;
  return [...existing, incoming];
}
