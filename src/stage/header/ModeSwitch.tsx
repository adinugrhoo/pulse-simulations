"use client";

import { cn } from "@/lib/cn";
import { useThemeChoice, type ViewMode } from "@/theme/store";
import { Popover } from "./Popover";

const MODES: { id: ViewMode; label: string; hint: string }[] = [
  {
    id: "prototype",
    label: "Prototype",
    hint: "Free exploration. The POS overlay and receipt print never pop up on their own (P still opens the POS).",
  },
  {
    id: "demo",
    label: "Demo",
    hint: "For showing the flow. POS overlay and receipt print run on their triggers, with a caption for each step.",
  },
];

/** Header dropdown: prototype (free exploration) or demo (overlays on, captions under the devices). */
export function ModeSwitch() {
  const mode = useThemeChoice((s) => s.viewMode);
  const setMode = useThemeChoice((s) => s.setViewMode);
  const current = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <Popover label={`${current.label} mode`} width={300} align="right">
      {(close) => (
        <div className="flex flex-col gap-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setMode(m.id);
                close();
              }}
              className={cn(
                "w-full rounded-lg border p-2 text-left transition",
                m.id === mode
                  ? "border-white/40 bg-white/10"
                  : "border-neutral-800 bg-neutral-900/30 hover:border-neutral-700",
              )}
            >
              <span className="block text-xs font-medium text-neutral-100">{m.label}</span>
              <span className="mt-0.5 block text-[10px] leading-snug text-neutral-500">{m.hint}</span>
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}
