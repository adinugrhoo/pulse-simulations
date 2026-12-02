"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import type { SplitPlan } from "@/engine/types";
import { C, Icon, LINE, PrimaryButton, SERIF, VibeSheet, fmt } from "./ui";

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Pulse's split-bill sheets (same rules as bill/SplitSheets.tsx) in lokkee's
 * dress: cream sheet, serif titles, outlined rows, the accent for what you press.
 */

function PieGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M20 20V4a16 16 0 0 1 13.9 8z" fill="currentColor" opacity=".85" />
      <path d="M20 20l13.9-8A16 16 0 0 1 20 36z" fill="currentColor" opacity=".35" />
    </svg>
  );
}

function CustomGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M9 6h20v28l-2.5-1.7L24 34l-2.5-1.7L19 34l-2.5-1.7L14 34l-2.5-1.7L9 34z" />
      <path d="M13.5 13h11M13.5 18.5h8M13.5 24h5" />
    </svg>
  );
}

export function VibeChooseSplitSheet({ onPick, onClose }: { onPick: (m: SplitPlan["mode"]) => void; onClose: () => void }) {
  const options = [
    { mode: "equal" as const, title: "Split equally", sub: "Everyone at the table pays the same", Glyph: PieGlyph },
    { mode: "custom" as const, title: "Pay a custom amount", sub: "Put in what you want to cover", Glyph: CustomGlyph },
  ];
  return (
    <VibeSheet onClose={onClose}>
      <p className={cn(SERIF, "px-[22px] pt-5 pb-4 text-[25px]")}>Split the bill</p>
      <div className="flex flex-col gap-3 px-[22px] pb-8">
        {options.map(({ mode, title, sub, Glyph }) => (
          <button
            key={mode}
            onClick={() => onPick(mode)}
            className="flex items-center gap-4 rounded-[14px] border px-4 py-4 text-left transition active:scale-[0.99]"
            style={{ borderColor: "rgba(34,27,20,.2)", background: C.surface }}
          >
            <Glyph className="size-9 shrink-0 text-(--mobile-primary)" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className={cn(SERIF, "text-[18px]")}>{title}</span>
              <span className="text-[13.5px]" style={{ color: C.fg3 }}>
                {sub}
              </span>
            </span>
            <Icon.Right className="size-5" />
          </button>
        ))}
      </div>
    </VibeSheet>
  );
}

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
  const box = "flex size-12 shrink-0 items-center justify-center rounded-[12px] border transition active:scale-95 disabled:opacity-35";
  return (
    <div className="flex items-center gap-3">
      <button aria-label={`Decrease ${label}`} className={box} style={{ borderColor: "rgba(34,27,20,.24)" }} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon.Minus className="size-5" />
      </button>
      <div className="flex h-12 min-w-px flex-1 items-center justify-center rounded-[12px] text-[20px] font-normal tabular-nums" style={{ background: C.surface2 }}>
        {value}
      </div>
      <button aria-label={`Increase ${label}`} className={box} style={{ borderColor: "rgba(34,27,20,.24)" }} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon.Plus className="size-5" />
      </button>
    </div>
  );
}

export function VibeSplitBillSheet({
  grand,
  initial,
  onConfirm,
  onClose,
}: {
  grand: number;
  initial?: SplitPlan["mode"];
  onConfirm: (plan: SplitPlan) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<SplitPlan["mode"]>(initial ?? "equal");
  const [people, setPeople] = useState(2);
  const [many, setMany] = useState(false);
  const [payingFor, setPayingFor] = useState(2);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);

  const each = cents(grand / people);
  const count = many ? Math.min(payingFor, people - 1) : 1;
  const customAmount = Math.min(grand, Math.max(0, Number(amount) || 0));
  const share = mode === "equal" ? cents(Math.min(grand, each * count)) : cents(customAmount);
  const ready = name.trim().length > 0 && share > 0;

  const setPeopleCount = (n: number) => {
    setPeople(n);
    setPayingFor((p) => Math.min(p, Math.max(1, n - 1)));
  };

  const field = "h-12 w-full rounded-[12px] border px-4 text-[15.5px] outline-none placeholder:text-[#615746]/60";

  return (
    <VibeSheet onClose={onClose}>
      <p className={cn(SERIF, "px-[22px] pt-5 pb-4 text-[25px]")}>Split the bill</p>
      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-[22px]">
        <div className="flex rounded-[12px] p-1" style={{ background: C.surface2 }}>
          {(
            [
              ["equal", "Equally"],
              ["custom", "Custom amount"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={cn("flex-1 rounded-[9px] py-2.5 text-[14.5px] transition", mode === id ? "font-medium shadow-sm" : "")}
              style={mode === id ? { background: C.surface, color: C.fg } : { color: C.fg3 }}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "equal" ? (
          <div className="flex flex-col gap-3">
            <p className="text-[14.5px]" style={{ color: C.fg2 }}>
              People at the table
            </p>
            <Stepper value={people} min={2} max={20} onChange={setPeopleCount} label="people" />
            <p className="text-[14px]" style={{ color: C.fg3 }}>
              Each pays <span className="font-medium" style={{ color: C.fg }}>{fmt(each)}</span>
            </p>
            <button
              onClick={() => setMany((m) => !m)}
              aria-pressed={many}
              className="flex items-center gap-2.5 py-1 text-left text-[14.5px]"
            >
              <span
                className={cn("flex size-5 items-center justify-center rounded-[6px] border", many && "border-(--mobile-primary) bg-(--mobile-primary) text-white")}
                style={many ? undefined : { borderColor: "rgba(34,27,20,.3)" }}
              >
                {many ? <Icon.Check className="size-3" /> : null}
              </span>
              I&apos;m paying for more than one person
            </button>
            {many ? (
              <Stepper value={count} min={1} max={Math.max(1, people - 1)} onChange={setPayingFor} label="people paid for" />
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-[14.5px]" style={{ color: C.fg2 }}>
              Amount you want to pay
            </p>
            <label className={cn(field, "flex items-center gap-2")} style={{ borderColor: "rgba(34,27,20,.24)", background: C.surface }}>
              <span style={{ color: C.fg3 }}>SGD</span>
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                placeholder={`0.00 – ${grand.toFixed(2)}`}
                className="min-w-px flex-1 bg-transparent outline-none placeholder:text-[#615746]/60"
              />
            </label>
            <p className="text-[14px]" style={{ color: C.fg3 }}>
              Left for the others <span className="font-medium" style={{ color: C.fg }}>{fmt(cents(grand - share))}</span>
            </p>
          </div>
        )}

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className={field}
          style={{ borderColor: "rgba(34,27,20,.24)", background: C.surface }}
        />

        <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: LINE }}>
          <span className="text-[15px]" style={{ color: C.fg2 }}>
            You pay
          </span>
          <span className="text-[18px] font-normal">
            {fmt(share)}
            <span className="text-[14px]" style={{ color: C.fg3 }}>
              {" "}
              / {grand.toFixed(2)}
            </span>
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 px-[22px] pt-4 pb-7">
        <PrimaryButton
          disabled={!ready}
          className="w-full"
          onClick={() =>
            onConfirm({
              mode,
              people: mode === "equal" ? people : 1,
              payingFor: mode === "equal" ? count : 1,
              name: name.trim(),
              share,
            })
          }
        >
          Confirm
        </PrimaryButton>
        <button
          onClick={() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="flex items-center gap-2 text-[14.5px] font-medium text-(--mobile-primary)"
        >
          <Icon.Copy className="size-4" />
          {copied ? "Link copied" : "Share payment link"}
        </button>
      </div>
    </VibeSheet>
  );
}
