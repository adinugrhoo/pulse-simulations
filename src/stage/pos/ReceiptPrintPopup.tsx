"use client";

import { useEffect, useRef, useState } from "react";
import { useSim } from "@/engine/store";
import type { Table } from "@/engine/types";
import { cn } from "@/lib/cn";
import { isDemoMode } from "@/theme/store";
import { showCaption } from "../demo/captions";
import { PROGRESSIVE_BLUR } from "../glass";

const SLIDE_MS = 600;

/** A bill is settled once the table is billed, or its partial payments have left nothing owing. */
const settled = (t: Table) => t.status === "billed" || (t.status === "partial" && (t.balance ?? 1) <= 0);

/**
 * Once a table's bill is fully paid (one payment or the last of several), the Pulse device prints
 * the customer's receipt: a square clip of the printer rises from the bottom-right corner over a
 * soft corner shadow, plays once, and slides back down when it ends.
 */
export function ReceiptPrintPopup() {
  const [run, setRun] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(
    () =>
      useSim.subscribe((state, prev) => {
        // a reset or phase switch rebuilds the floor from the seed; that's not a payment
        if (state.tick <= prev.tick) return;
        const paid = state.tables.some((t) => {
          const before = prev.tables.find((p) => p.id === t.id);
          return settled(t) && !(before && settled(before));
        });
        // prototype mode explores freely: no print clip
        if (!paid || !isDemoMode()) return;
        showCaption({
          title: "Payment is completed",
          body: "Payment receipt printed automatically at this step from the Pulse device",
        });
        setRun((r) => r + 1);
        setMounted(true);
        requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      }),
    [],
  );

  // each payment plays the clip from the start
  useEffect(() => {
    const v = video.current;
    if (!shown || !v) return;
    v.currentTime = 0;
    v.muted = false;
    // sound needs a prior user gesture; fall back to a silent clip rather than none
    v.play().catch(() => {
      v.muted = true;
      void v.play();
    });
  }, [shown, run]);

  const hide = () => {
    setShown(false);
    setTimeout(() => setMounted(false), SLIDE_MS);
  };

  if (!mounted) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90]" aria-live="polite">
      {/* shadow pooled in the bottom-right corner only, blurring harder toward the corner */}
      <div
        aria-hidden
        className={cn("absolute inset-0 transition-opacity ease-out", shown ? "opacity-100" : "opacity-0")}
        style={{ transitionDuration: `${SLIDE_MS}ms` }}
      >
        {PROGRESSIVE_BLUR.map((l) => {
          const mask = `radial-gradient(circle at 100% 100%, black 0%, black ${l.stop * 0.25}%, transparent ${l.stop * 0.55}%)`;
          return (
            <div
              key={l.blur}
              className="absolute inset-0"
              style={{
                backdropFilter: `blur(${l.blur}px)`,
                WebkitBackdropFilter: `blur(${l.blur}px)`,
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            />
          );
        })}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_100%_100%,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.25)_28%,transparent_55%)]" />
      </div>

      <div
        className="absolute right-8 bottom-8 size-[min(340px,38vh)] rounded-[40px] bg-white p-3.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] transition-[transform,opacity] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{
          transitionDuration: `${SLIDE_MS}ms`,
          transform: shown ? "translateY(0)" : "translateY(calc(100% + 48px))",
          opacity: shown ? 1 : 0,
        }}
      >
        <video
          ref={video}
          src="/videos/receipt-print.mp4"
          playsInline
          preload="auto"
          onEnded={hide}
          className="size-full rounded-[28px] bg-neutral-900 object-cover"
        />
      </div>
    </div>
  );
}
