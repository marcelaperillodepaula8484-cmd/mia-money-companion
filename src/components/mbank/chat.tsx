import { ArrowUp, Menu, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useConversations } from "@/hooks/use-conversations";
import type { ChatMessage } from "@/lib/finance/chat-types";
import { financeSource } from "@/lib/finance/data-source";
import { GREETING, SUGGESTIONS, answerQuestion } from "@/lib/finance/mia";
import { cn } from "@/lib/utils";

import { BlockView } from "./blocks";
import { DemoBadge, MiaAvatar, MonogramMark, Wordmark } from "./logo";
import { RichText } from "./rich-text";
import { SidebarContent } from "./sidebar";

const newId = () => crypto.randomUUID();
const MIN_THINKING_MS = 500;

function SuggestionChip({ label, onPick }: { label: string; onPick: (text: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(label)}
      className="shrink-0 rounded-full border bg-card px-3.5 py-2 text-sm text-foreground/80 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/30 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      {label}
    </button>
  );
}

function MiaMessage({
  message,
  onRetry,
}: {
  message: Pick<ChatMessage, "text" | "blocks" | "retry">;
  onRetry?: (text: string) => void;
}) {
  return (
    <div className="animate-in space-y-3 duration-300 fade-in slide-in-from-bottom-2">
      <div className="flex items-start gap-3">
        <MiaAvatar className="mt-0.5" />
        <div
          className={cn(
            "min-w-0 rounded-2xl rounded-tl-md border bg-card px-4 py-3 text-[15px] leading-relaxed shadow-soft",
            message.retry && "border-destructive/30",
          )}
        >
          <RichText text={message.text} />
          {message.retry && onRetry && (
            <button
              type="button"
              onClick={() => onRetry(message.retry ?? "")}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium transition hover:bg-accent"
            >
              <RotateCcw className="size-3.5" />
              Tentar novamente
            </button>
          )}
        </div>
      </div>
      {message.blocks.length > 0 && (
        <div className="space-y-3 sm:pl-11">
          {message.blocks.map((block, i) => (
            <BlockView key={i} block={block} />
          ))}
        </div>
      )}
    </div>
  );
}

function UserMessage({ text }: { text: string }) {
  return (
    <div className="flex animate-in justify-end duration-300 fade-in slide-in-from-bottom-2">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-primary-foreground">
        {text}
      </div>
    </div>
  );
}

function Thinking() {
  return (
    <div className="flex items-start gap-3" role="status" aria-label="Mia está respondendo">
      <MiaAvatar className="mt-0.5" />
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border bg-card px-4 py-4 shadow-soft">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-2 animate-mia-dot rounded-full bg-primary-glow"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export function Chat() {
  const { conversations, appendMessage, removeConversation } = useConversations();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [thinkingIn, setThinkingIn] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const active = conversations.find((c) => c.id === activeId);
  const messages = active?.messages ?? [];
  const thinking = thinkingIn !== null && thinkingIn === activeId;
  const busy = thinkingIn !== null;

  useEffect(() => {
    if (messages.length === 0) {
      // conversa nova: a saudação fica no topo, visível
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, thinking, activeId]);

  const resizeInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;
      const conversationId = activeId ?? newId();
      appendMessage(conversationId, { id: newId(), role: "user", text, blocks: [] });
      setActiveId(conversationId);
      setDraft("");
      if (inputRef.current) inputRef.current.style.height = "auto";
      setThinkingIn(conversationId);
      try {
        const [reply] = await Promise.all([
          answerQuestion(text, financeSource),
          new Promise((resolve) => setTimeout(resolve, MIN_THINKING_MS)),
        ]);
        appendMessage(conversationId, { id: newId(), role: "mia", ...reply });
      } catch {
        appendMessage(conversationId, {
          id: newId(),
          role: "mia",
          text: "Não consegui consultar os dados agora. Nada foi alterado. Você pode tentar de novo em instantes.",
          blocks: [],
          retry: text,
        });
      } finally {
        setThinkingIn(null);
      }
    },
    [activeId, appendMessage, busy],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft);
    }
  };

  const startNew = () => {
    setActiveId(null);
    setMenuOpen(false);
    inputRef.current?.focus();
  };
  const select = (id: string) => {
    setActiveId(id);
    setMenuOpen(false);
  };
  const remove = (id: string) => {
    removeConversation(id);
    if (id === activeId) setActiveId(null);
  };

  const sidebar = (
    <SidebarContent
      conversations={conversations}
      activeId={activeId}
      onSelect={select}
      onNew={startNew}
      onDelete={remove}
    />
  );
  const empty = messages.length === 0;

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="hidden w-72 shrink-0 md:block">{sidebar}</aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[85%] max-w-xs border-0 p-0 [&>button]:text-sidebar-foreground">
          <SheetTitle className="sr-only">Menu do MBank</SheetTitle>
          <SheetDescription className="sr-only">Nova conversa e histórico</SheetDescription>
          {sidebar}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b bg-card/80 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card md:hidden"
            >
              <Menu className="size-4" />
            </button>
            <MonogramMark className="size-8 rounded-lg md:hidden" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-base leading-tight font-semibold">
                <span className="max-[399px]:sr-only md:hidden">MBank</span>
                <span className="hidden md:inline">Mia · Assistente financeira</span>
              </h1>
              <p className="hidden truncate text-xs text-muted-foreground md:block">
                Respostas simuladas sobre uma amostra local
              </p>
            </div>
          </div>
          <DemoBadge />
        </header>

        <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6">
            {empty ? (
              <div className="flex flex-1 flex-col justify-center py-6">
                <div className="flex items-center gap-2.5">
                  <MonogramMark className="size-11" />
                  <Wordmark className="text-2xl" />
                </div>
                <h2 className="mt-6 max-w-xl font-display text-3xl leading-[1.15] font-semibold tracking-tight text-balance sm:text-4xl">
                  Olá! Sou a Mia, sua assistente financeira do MBank.
                </h2>
                <p className="mt-3 text-lg text-muted-foreground">
                  O que você quer entender sobre suas finanças hoje?
                </p>
                <div className="mt-8 flex flex-wrap gap-2.5">
                  {SUGGESTIONS.map((s) => (
                    <SuggestionChip key={s} label={s} onPick={(t) => void send(t)} />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <MiaMessage message={{ text: GREETING, blocks: [] }} />
                {messages.map((m) =>
                  m.role === "user" ? (
                    <UserMessage key={m.id} text={m.text} />
                  ) : (
                    <MiaMessage key={m.id} message={m} onRetry={(t) => void send(t)} />
                  ),
                )}
                {thinking && <Thinking />}
              </>
            )}
            <div ref={endRef} />
          </div>
        </main>

        <div className="border-t bg-card/80 backdrop-blur-md">
          <div className="mx-auto w-full max-w-3xl px-4 pt-3 sm:px-6">
            {!empty && (
              <div className="scrollbar-none -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
                {SUGGESTIONS.map((s) => (
                  <SuggestionChip key={s} label={s} onPick={(t) => void send(t)} />
                ))}
              </div>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(draft);
              }}
              className="flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-soft transition focus-within:border-primary/40 focus-within:ring-3 focus-within:ring-ring/15"
            >
              <label htmlFor="mia-input" className="sr-only">
                Mensagem para a Mia
              </label>
              <textarea
                id="mia-input"
                ref={inputRef}
                rows={1}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  resizeInput();
                }}
                onKeyDown={onKeyDown}
                placeholder="Pergunte sobre suas finanças…"
                className="max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-[15px] leading-relaxed outline-hidden placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={!draft.trim() || busy}
                aria-label="Enviar mensagem"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-glow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:opacity-40"
              >
                <ArrowUp className="size-5" />
              </button>
            </form>
            <footer className="py-2.5 text-center text-xs text-muted-foreground">
              Desenvolvido por Marcela Perillo | Projeto DIO
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
