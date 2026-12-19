import { useCallback, useEffect, useState } from "react";

import type { ChatMessage, Conversation } from "@/lib/finance/chat-types";

const STORAGE_KEY = "mbank.conversations.v1";

function load(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

/** Histórico de conversas guardado neste navegador (Etapa 1, sem contas de usuário). */
export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setConversations(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // armazenamento cheio ou bloqueado: o histórico vale só para esta sessão
    }
  }, [conversations, hydrated]);

  const appendMessage = useCallback((conversationId: string, message: ChatMessage) => {
    setConversations((prev) => {
      const existing = prev.find((c) => c.id === conversationId);
      const updated: Conversation = existing
        ? { ...existing, updatedAt: Date.now(), messages: [...existing.messages, message] }
        : {
            id: conversationId,
            title: message.text.length > 42 ? `${message.text.slice(0, 42)}…` : message.text,
            updatedAt: Date.now(),
            messages: [message],
          };
      return [updated, ...prev.filter((c) => c.id !== conversationId)];
    });
  }, []);

  const removeConversation = useCallback((conversationId: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
  }, []);

  return { conversations, appendMessage, removeConversation };
}
