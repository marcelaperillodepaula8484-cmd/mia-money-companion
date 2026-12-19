import { cn } from "@/lib/utils";

/** Monograma M do MBank. */
export function MonogramMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-primary-foreground shadow-soft",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="size-[62%]" fill="none">
        <path
          d="M15 46V19l17 19 17-19v27"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-xl font-semibold tracking-tight", className)}>
      MBank
    </span>
  );
}

export function MiaAvatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-gradient font-display text-sm font-semibold text-primary-foreground",
        className,
      )}
      aria-hidden="true"
    >
      M
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-accent px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-accent-foreground sm:text-xs",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-primary-glow" aria-hidden="true" />
      Demonstração · Dados fictícios
    </span>
  );
}
