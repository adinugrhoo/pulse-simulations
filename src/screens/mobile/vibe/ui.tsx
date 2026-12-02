"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { facultyGlyphic, jost } from "@/lib/fonts";
import { DishImage } from "@/menu/DishImage";

/**
 * SW Vibe Pro: the mobile customer screens in the "lokkee" studio prototype's
 * design language (cream paper ground, Faculty Glyphic titles over light Jost,
 * glass bottom bars, scalloped receipts), carrying Pulse's own menu, photos and
 * engine. The accent is the theme's `--mobile-primary`, where lokkee used green.
 *
 * Palette, radii and type sizes are lifted from lokkee's theme.css `:root`.
 */

export const C = {
  bg: "#F1ECE3",
  surface: "#F7F3EB",
  surface2: "#E6DFD2",
  edge: "#D6CCBA",
  fg: "#221B14",
  fg2: "#4E4335",
  fg3: "#615746",
  gold: "#9A7C43",
  flag: "#C5242D",
} as const;

/** Venue's voice: titles, dish names. */
export const SERIF = facultyGlyphic.className;

export const fmt = (n: number) => `SGD ${n.toFixed(2)}`;

/** Primary at a given strength over transparent, for washes and hairlines. */
export const tint = (pct: number) => `color-mix(in oklab, var(--mobile-primary) ${pct}%, transparent)`;

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.13 0 0 0 0 0.1 0 0 0 0 0.08 0 0 0 1 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/** Screen root: cream ground, Jost light, and lokkee's paper grain over everything. */
export function VibeScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(jost.className, "relative flex size-full flex-col overflow-hidden font-light", className)}
      style={{ background: C.bg, color: C.fg }}
    >
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-50 mix-blend-multiply"
        style={{ backgroundImage: GRAIN, opacity: 0.055 }}
      />
    </div>
  );
}

/* --------------------------------- icons --------------------------------- */

type IconProps = { className?: string; style?: CSSProperties };
const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Icon = {
  Plus: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  Minus: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M5 12h14" />
    </svg>
  ),
  Trash: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
    </svg>
  ),
  Back: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  ),
  Down: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  ),
  Right: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  ),
  Arrow: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  Search: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </svg>
  ),
  Burger: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <path d="M3 6h18M3 12h18M3 18h12" />
    </svg>
  ),
  Filter: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.4}>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="9" cy="7" r="1.8" fill="#F1ECE3" />
      <circle cx="15" cy="12" r="1.8" fill="#F1ECE3" />
      <circle cx="8" cy="17" r="1.8" fill="#F1ECE3" />
    </svg>
  ),
  Bag: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <path d="M5 9h14l-1.2 11H6.2zM9 9V7a3 3 0 0 1 6 0v2" />
    </svg>
  ),
  Check: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={2}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  Copy: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h2" />
    </svg>
  ),
  Globe: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.4}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" />
    </svg>
  ),
  Sparkle: ({ className, style }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor">
      <path d="M10 2l1.6 5.4L17 9l-5.4 1.6L10 16l-1.6-5.4L3 9l5.4-1.6z" />
      <path d="M18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9z" />
    </svg>
  ),
  Mail: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4 7l8 6 8-6" />
    </svg>
  ),
  Star: ({ className, filled }: IconProps & { filled?: boolean }) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.3} fill={filled ? "currentColor" : "none"}>
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" />
    </svg>
  ),
  Shield: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2.5l8 3v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10v-6z" />
      <path d="M8.5 12l2.5 2.5 4.5-4.5" fill="none" stroke="#F1ECE3" strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  ),
  Pencil: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.6}>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
    </svg>
  ),
  Close: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  Receipt: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.5}>
      <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  ),
  User: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={1.4}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </svg>
  ),
  Flame: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2c1 3.5 5 5.7 5 10.5A5 5 0 0 1 12 18a5 5 0 0 1-5-5.5c0-2 1-3.3 2-4.3.2 1.6 1 2.6 2 3 0-3.2 0-6.2 1-9.2z" transform="translate(0 2)" />
    </svg>
  ),
  ThumbUp: ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M3 10h3.5v10H3zM8.5 20V10l4.5-7c1.3.2 2 1.2 1.8 2.6L14.2 9H20a1.6 1.6 0 0 1 1.6 1.9l-1.5 7.6A2 2 0 0 1 18.1 20z" />
    </svg>
  ),
};

/* ------------------------------- primitives ------------------------------ */

/** The round "+" seal that sits on a dish photo: lokkee's add button, in the theme accent. */
export function AddSeal({ onClick, label, className }: { onClick: () => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex size-8 items-center justify-center rounded-full bg-(--mobile-primary) text-white shadow-[0_6px_14px_-6px_rgba(43,32,20,.7)] transition active:scale-90",
        className,
      )}
    >
      <Icon.Plus className="size-4" />
    </button>
  );
}

/** A dish photo on the card's paper, rounded like every picture in lokkee (14px). */
export function Shot({
  src,
  alt,
  className,
  sizes,
  children,
  rounded = "rounded-[14px]",
}: {
  src?: string;
  alt: string;
  className?: string;
  sizes?: string;
  children?: ReactNode;
  rounded?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden", rounded, className)} style={{ background: C.surface }}>
      <DishImage src={src} alt={alt} sizes={sizes} className="object-cover" />
      {children}
    </div>
  );
}

/** Lokkee's spaced-capitals button label. */
export const CAPS = "text-[12.5px] font-medium uppercase tracking-[0.24em]";

export function PrimaryButton({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        CAPS,
        "flex h-[52px] items-center justify-center gap-3 rounded-[12px] bg-(--mobile-primary) px-5 text-white transition active:scale-[0.98] disabled:opacity-45",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function OutlineButton({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        CAPS,
        "flex h-[52px] items-center justify-center rounded-[12px] border px-5 transition active:scale-[0.98]",
        className,
      )}
      style={{ borderColor: C.fg, color: C.fg, background: C.surface }}
    >
      {children}
    </button>
  );
}

/** The frosted bar every lokkee screen ends on. Absolutely placed over the scroller. */
export function GlassDock({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 pb-3">
      <div
        className={cn(
          "pointer-events-auto rounded-[26px] border border-white/80 p-2.5 shadow-[0_24px_60px_-28px_rgba(43,32,20,.55)] backdrop-blur-xl",
          className,
        )}
        style={{ background: "rgba(247,243,235,.82)" }}
      >
        {children}
      </div>
    </div>
  );
}

/** "‹  Title" header used by the cart and the bill. */
export function TitleBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div
      className="relative z-20 flex h-[56px] shrink-0 items-center justify-center border-b"
      style={{ borderColor: "rgba(34,27,20,.13)", background: C.bg }}
    >
      <button onClick={onBack} aria-label="Back" className="absolute left-3 flex size-10 items-center justify-center">
        <Icon.Back className="size-5" />
      </button>
      <p className={cn(SERIF, "text-[22px] leading-none")}>{title}</p>
    </div>
  );
}

/** A row of half-circle bumps: the torn top or bottom of a lokkee receipt. */
export function Scallop({ flip, color = C.surface }: { flip?: boolean; color?: string }) {
  return (
    <div
      aria-hidden
      className={cn("h-[7px] w-full", flip && "rotate-180")}
      style={{
        backgroundImage: `radial-gradient(circle at 9px 7px, ${color} 6.5px, transparent 7px)`,
        backgroundSize: "18px 7px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
}

/** Uppercase spaced eyebrow label. */
export function Eyebrow({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <p className={cn("text-[11.5px] font-medium uppercase tracking-[0.24em]", className)} style={style}>
      {children}
    </p>
  );
}

/** Thin ring that spins while something is on its way. */
export function Spinner() {
  return (
    <div className="relative size-14">
      <div className="absolute inset-0 rounded-full border-[2.5px]" style={{ borderColor: tint(18) }} />
      <div className="absolute inset-0 animate-spin rounded-full border-[2.5px] border-transparent border-t-(--mobile-primary)" />
    </div>
  );
}

/** Lokkee's "Sending to the kitchen" interstitial, reused for the other waits. */
export function WaitScreen({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 pb-10 text-center">
      <Spinner />
      <div className="flex flex-col items-center gap-2">
        <p className={cn(SERIF, "text-[30px] leading-[1.05] tracking-[-0.01em]")}>{title}</p>
        <p className="text-[14px]" style={{ color: C.fg2 }}>
          {sub}
        </p>
      </div>
    </div>
  );
}

/** Bottom sheet over a screen: dimmed backdrop, cream card, slides up. */
export function VibeSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShow(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <button
        aria-label="Dismiss"
        onClick={onClose}
        className={cn("absolute inset-0 bg-[#221B14]/45 transition-opacity duration-200", show ? "opacity-100" : "opacity-0")}
      />
      <div
        className={cn(
          "relative flex max-h-[92%] flex-col rounded-t-[26px] transition-transform duration-300 ease-[cubic-bezier(.22,1,.28,1)]",
          show ? "translate-y-0" : "translate-y-full",
        )}
        style={{ background: C.bg }}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full" style={{ background: C.edge }} />
        {children}
      </div>
    </div>
  );
}

/** Radio dot used by option rows and the payment methods. */
export function Radio({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "flex size-[22px] shrink-0 items-center justify-center rounded-full border transition",
        on ? "border-(--mobile-primary) bg-(--mobile-primary) text-white" : "",
      )}
      style={on ? undefined : { borderColor: "rgba(34,27,20,.3)" }}
    >
      {on ? <Icon.Check className="size-3" /> : null}
    </span>
  );
}

export const LINE = "rgba(34,27,20,.13)";
export const LINE2 = "rgba(34,27,20,.24)";
