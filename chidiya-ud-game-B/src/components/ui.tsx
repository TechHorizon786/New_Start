import { useEffect, useMemo, type ReactNode } from "react";
import { cn } from "@/utils/cn";

// ------------------------------------------------------------- Segmented ----
export interface SegOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  buttonClassName,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegOption<T>[];
  className?: string;
  buttonClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1 rounded-2xl border-[2.5px] border-ink bg-white/75 p-1 shadow-[0_3px_0_rgba(44,33,24,0.85)]",
        className,
      )}
      role="tablist"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-xl px-3 py-1.5 text-[0.82rem] font-extrabold leading-tight transition-all duration-150 sm:text-sm",
              active
                ? "bg-ink text-paper shadow-[0_2px_0_rgba(0,0,0,0.35)]"
                : "text-ink-soft hover:bg-ink/[0.07] hover:text-ink active:scale-95",
              buttonClassName,
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Toggle ----
export function Toggle({
  checked,
  onChange,
  icon,
  label,
  activeClass = "bg-leaf",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  icon?: ReactNode;
  label: ReactNode;
  activeClass?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2.5 rounded-2xl border-[2.5px] border-ink bg-white/75 px-3 py-2 shadow-[0_3px_0_rgba(44,33,24,0.85)] transition active:translate-y-[2px] active:shadow-[0_1px_0_rgba(44,33,24,0.85)]"
    >
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border-2 border-ink transition-colors",
          checked ? activeClass : "bg-black/15",
        )}
      >
        <span
          className={cn(
            "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-ink bg-white transition-all",
            checked ? "left-[22px]" : "left-[2px]",
          )}
        />
      </span>
      <span className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
        {icon}
        {label}
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- Modal ----
export function Modal({
  open,
  onClose,
  children,
  labelledBy,
  maxWidth = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-[3px] animate-fade-in sm:items-center sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          "nice-scroll max-h-[92dvh] w-full overflow-y-auto rounded-t-[2rem] border-[3px] border-ink bg-paper p-5 shadow-[0_10px_0_rgba(44,33,24,0.9)] animate-slide-up sm:rounded-[2rem] sm:p-7",
          maxWidth,
        )}
      >
        {children}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- Confetti -----
const CONFETTI_COLORS = ["#ff8a1e", "#ff4d6d", "#20b457", "#11a3dd", "#7c3aed", "#ffd23f"];

export function Confetti({ count = 36 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 2.4,
        duration: 2.8 + Math.random() * 2.6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 7 + Math.random() * 8,
        round: Math.random() > 0.6,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 1.7,
            background: p.color,
            borderRadius: p.round ? "50%" : 2,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

// ------------------------------------------------------------- Speaker ------
export function SpeakerBars({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-end gap-[2px]", className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-current animate-bob"
          style={{ height: `${8 + i * 4}px`, animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </span>
  );
}

// --------------------------------------------------------- Lang labels ------
export function tr(lang: "hi" | "hinglish" | "en", bag: { hi: string; hinglish: string; en: string }): string {
  return bag[lang] ?? bag.hinglish;
}
