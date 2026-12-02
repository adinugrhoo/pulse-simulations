"use client";

import { useEffect } from "react";
import { useSim } from "@/engine/store";
import { cn } from "@/lib/cn";
import { figtree } from "@/lib/fonts";
import { useThemeChoice } from "@/theme/store";
import { captionFor, showCaption, useCaption } from "./captions";

/**
 * Demo mode: a caption under the tablet saying what the current step is, set in Figtree.
 * Follows every sim event (stepper or a tap on either device); overlays add their own.
 */
export function DemoCaption() {
  const demo = useThemeChoice((s) => s.viewMode === "demo");
  const caption = useCaption((s) => s.caption);
  const centered = useCaption((s) => s.centered);

  useEffect(
    () =>
      useSim.subscribe((state, prev) => {
        if (state.log === prev.log) return;
        // reset or phase switch: start over without a caption
        if (!state.log.length) {
          useCaption.getState().clear();
          return;
        }
        const next = captionFor(state.log[0].event);
        if (next) showCaption(next);
      }),
    [],
  );

  if (!demo) return null;

  const text = caption ? (
    <div key={caption.id} className="animate-caption-in relative -top-[6px]">
      <p className="text-[clamp(16px,1.6vw,26px)] leading-[1.1] font-semibold tracking-[-0.01em] text-white">
        {caption.title}
      </p>
      {caption.body ? <p className="mt-1 text-[clamp(11px,0.8vw,12px)] leading-snug text-neutral-300">{caption.body}</p> : null}
    </div>
  ) : null;

  return (
    <div
      aria-live="polite"
      // pl-8 matches the 32px air DeviceFrame keeps either side of the tablet's photo bezel; the
      // slot keeps its height while the caption is centred so the tablet doesn't jump
      className={cn(figtree.className, "pointer-events-none relative h-[64px] shrink-0 pl-8")}
    >
      {centered ? (
        // POS overlay up: centred under its iPad, above the overlay's dim
        <div className="fixed inset-x-0 bottom-8 z-[95] flex justify-center px-10 text-center">{text}</div>
      ) : (
        text
      )}
    </div>
  );
}
