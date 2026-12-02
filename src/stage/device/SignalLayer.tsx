"use client";

import Image from "next/image";
import { useEffect } from "react";
import type { DeviceId } from "@/config/global";
import { useSim } from "@/engine/store";
import type { Signal } from "@/engine/types";
import { cn } from "@/lib/cn";
import { figtree } from "@/lib/fonts";

const TONE: Record<string, string> = {
  info: "bg-neutral-900 text-white",
  success: "bg-emerald-600 text-white",
  alert: "bg-amber-500 text-neutral-950",
};

/** Slide in 0.6s, hold 3s, slide out 0.6s: matches `animate-toast-slide`. */
const TABLE_OPEN_MS = 4200;

/** Figma 3172:101: a table chip beside the action it asks the waiter to take. */
function TableOpenToast({ signal, onDismiss }: { signal: Signal; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, TABLE_OPEN_MS);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <button
      type="button"
      onClick={onDismiss}
      className={cn(
        figtree.className,
        "animate-toast-slide pointer-events-auto flex items-center gap-1 self-end rounded-full bg-neutral-800/90 p-2 shadow-lg backdrop-blur-sm",
      )}
    >
      <span className="flex h-11 items-center justify-center gap-1 rounded-full bg-[#917b0a] p-3">
        <Image src="/figma/tablet/toast-bell.svg" alt="" width={24} height={24} className="size-6" />
        <span className="text-sm leading-none font-bold whitespace-nowrap text-white">{signal.title}</span>
      </span>
      <span className="flex h-11 items-center justify-center p-3 text-sm leading-none font-medium whitespace-nowrap text-[#cdcdcd]">
        {signal.body}
      </span>
    </button>
  );
}

/** Slide in, hold, slide out over 5s: same length as the chime, matches `animate-toast-slide-order`. */
const NEW_ORDER_MS = 5000;

/**
 * Figma 1802:12325: orange table chip + "Starting the order" for a table's first order;
 * Pulse green (the paid-table #008b6b) + "Order updated" for every order after it. Both chime.
 */
function NewOrderToast({ signal }: { signal: Signal }) {
  const updated = signal.kind === "success";
  const dismiss = useSim((s) => s.dismissSignal);
  const onDismiss = () => dismiss(signal.id);

  // keyed on the signal id only, so store updates mid-toast never restart the timer or chime
  useEffect(() => {
    const t = setTimeout(() => dismiss(signal.id), NEW_ORDER_MS);
    // browsers may block audio before the first user gesture; the toast still shows
    const chime = new Audio("/sounds/new-order.mp3");
    chime.play().catch(() => {});
    return () => {
      clearTimeout(t);
      chime.pause();
    };
  }, [dismiss, signal.id]);

  return (
    <button
      type="button"
      onClick={onDismiss}
      className={cn(
        figtree.className,
        "animate-toast-slide-order pointer-events-auto flex items-center gap-1 self-end rounded-full bg-neutral-800/90 p-2 shadow-lg backdrop-blur-sm",
      )}
    >
      <span
        className={cn(
          "flex h-11 items-center justify-center gap-1 rounded-full p-3",
          updated ? "bg-[#008b6b]" : "bg-[#ffb368]",
        )}
      >
        <Image
          src={updated ? "/figma/tablet/toast-bell-order-updated.svg" : "/figma/tablet/toast-bell-order.svg"}
          alt=""
          width={24}
          height={24}
          className="size-6"
        />
        <span
          className={cn(
            "text-sm leading-none font-bold whitespace-nowrap",
            updated ? "text-white" : "text-[#2c2c2c]",
          )}
        >
          {signal.title}
        </span>
      </span>
      <span className="flex h-11 items-center justify-center p-3 text-sm leading-none font-medium whitespace-nowrap text-[#cdcdcd]">
        {signal.body}
      </span>
    </button>
  );
}

const PAID_CHIME = { "partial-paid": "/sounds/partial-paid.mp3", "full-paid": "/sounds/full-paid.mp3" } as const;

/**
 * Figma 809:4346 / 1053:3550: mint table chip + "Partially paid the bill" or "Fully paid the bill",
 * each with its own chime. Same 5s slide as the new-order toast.
 */
function PaidToast({ signal }: { signal: Signal & { variant: keyof typeof PAID_CHIME } }) {
  const dismiss = useSim((s) => s.dismissSignal);
  const src = PAID_CHIME[signal.variant];

  useEffect(() => {
    const t = setTimeout(() => dismiss(signal.id), NEW_ORDER_MS);
    // browsers may block audio before the first user gesture; the toast still shows
    const chime = new Audio(src);
    chime.play().catch(() => {});
    return () => {
      clearTimeout(t);
      chime.pause();
    };
  }, [dismiss, signal.id, src]);

  return (
    <button
      type="button"
      onClick={() => dismiss(signal.id)}
      className={cn(
        figtree.className,
        "animate-toast-slide-order pointer-events-auto flex items-center gap-1 self-end rounded-full bg-neutral-800/90 p-2 shadow-lg backdrop-blur-sm",
      )}
    >
      <span className="flex h-11 items-center justify-center gap-1 rounded-full bg-[#8eecae] p-3">
        <Image src="/figma/tablet/toast-bell-paid.svg" alt="" width={24} height={24} className="size-6" />
        <span className="text-sm leading-none font-bold whitespace-nowrap text-[#2c2c2c]">{signal.title}</span>
      </span>
      <span className="flex h-11 items-center justify-center p-3 text-sm leading-none font-medium whitespace-nowrap text-[#cdcdcd]">
        {signal.body}
      </span>
    </button>
  );
}

const isPaid = (s: Signal): s is Signal & { variant: keyof typeof PAID_CHIME } =>
  s.variant === "partial-paid" || s.variant === "full-paid";

/** In-device toast stack. Shows only signals addressed to this device. */
export function SignalLayer({ device }: { device: DeviceId }) {
  const signals = useSim((s) => s.signals);
  const dismiss = useSim((s) => s.dismissSignal);
  const visible = signals.filter((s) => s.device === device).slice(0, 3);

  if (!visible.length) return null;

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-[70] flex flex-col gap-2">
      {visible.map((s) =>
        s.variant === "new-order" ? (
          <NewOrderToast key={s.id} signal={s} />
        ) : isPaid(s) ? (
          <PaidToast key={s.id} signal={s} />
        ) : s.variant === "table-open" ? (
          <TableOpenToast key={s.id} signal={s} onDismiss={() => dismiss(s.id)} />
        ) : (
          <button
            key={s.id}
            onClick={() => dismiss(s.id)}
            className={cn(
              "pointer-events-auto rounded-xl px-3 py-2 text-left shadow-lg ring-1 ring-black/10",
              TONE[s.kind],
            )}
          >
            <p className="text-[13px] leading-tight font-semibold">{s.title}</p>
            {s.body ? <p className="text-[11px] opacity-80">{s.body}</p> : null}
          </button>
        ),
      )}
    </div>
  );
}
