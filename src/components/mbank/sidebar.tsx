import { ExternalLink, MessageSquare, Plus, ShieldCheck, Trash2 } from "lucide-react";

import type { Conversation } from "@/lib/finance/chat-types";
import { cn } from "@/lib/utils";

import { MonogramMark, Wordmark } from "./logo";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function SidebarContent({ conversations, activeId, onSelect, onNew, onDelete }: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <MonogramMark className="bg-none bg-sidebar-primary text-sidebar-primary-foreground" />
        <Wordmark />
      </div>

      <div className="px-4">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-sidebar-primary px-4 py-2.5 text-sm font-semibold text-sidebar-primary-foreground transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-hidden"
        >
          <Plus className="size-4" />
          Nova conversa
        </button>
      </div>

      <nav className="mt-6 min-h-0 flex-1 overflow-y-auto px-3" aria-label="Histórico de conversas">
        <p className="px-2 pb-2 text-[11px] font-semibold tracking-wider uppercase opacity-60">
          Histórico
        </p>
        {conversations.length === 0 ? (
          <p className="px-2 text-sm opacity-60">Suas conversas com a Mia aparecem aqui.</p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={c.id === activeId ? "true" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg py-2 pr-9 pl-2.5 text-left text-sm transition hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-hidden",
                    c.id === activeId && "bg-sidebar-accent font-medium",
                  )}
                >
                  <MessageSquare className="size-4 shrink-0 opacity-70" />
                  <span className="truncate">{c.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c.id)}
                  aria-label={`Excluir conversa: ${c.title}`}
                  className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md opacity-60 transition hover:bg-sidebar hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-hidden md:opacity-0 md:group-hover:opacity-60"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="m-3 rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-3.5 text-xs leading-relaxed">
        <p className="flex items-center gap-1.5 font-semibold">
          <ShieldCheck className="size-4" />
          Etapa 1 · Dados locais
        </p>
        <p className="mt-1.5 opacity-75">
          Respostas simuladas com uma amostra fictícia. Nenhum banco ou API está conectado, e
          nenhuma credencial é pedida.
        </p>
        <a
          href="https://docs.pluggy.ai"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
        >
          Open Finance no Brasil: documentação da Pluggy
          <ExternalLink className="size-3" />
        </a>
      </div>
    </div>
  );
}
