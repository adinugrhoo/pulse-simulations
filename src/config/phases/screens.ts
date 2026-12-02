import type { MobileRegistry, PhaseId, PhaseScreens, TabletRegistry, ThemeId } from "@/config/types";
import { screens as phase1 } from "./phase-1/screens";
import { screens as phase2 } from "./phase-2/screens";

/**
 * Screen components per phase. Kept apart from ./index.ts (plain data) so the sim
 * engine can read phase config without pulling in React UI.
 */
const PHASE_SCREENS: Record<PhaseId, PhaseScreens> = {
  "1.0": phase1,
  "2.0": phase2,
};

/** Phase registry with the theme's swaps on top. */
export function registryFor(device: "mobile", phaseId: PhaseId, themeId: ThemeId): MobileRegistry;
export function registryFor(device: "tablet", phaseId: PhaseId, themeId: ThemeId): TabletRegistry;
export function registryFor(device: "mobile" | "tablet", phaseId: PhaseId, themeId: ThemeId) {
  const phase = PHASE_SCREENS[phaseId] ?? phase1;
  // a phone-only design (sidebar "Mobile design") may live in another phase's theme folder
  const swaps =
    phase.themes?.[themeId]?.[device] ??
    (device === "mobile" ? Object.values(PHASE_SCREENS).find((p) => p.themes?.[themeId]?.mobile)?.themes?.[themeId]?.mobile : undefined);
  return { ...phase[device], ...swaps };
}

/**
 * Themes that bring their own mobile screens, from every phase: the sidebar's "Mobile
 * design" picks. The phone screens read the sim, not the phase, so they work in any phase.
 */
export const mobileDesigns = (): ThemeId[] => [
  ...new Set(
    Object.values(PHASE_SCREENS).flatMap((p) =>
      Object.entries(p.themes ?? {})
        .filter(([, t]) => t?.mobile && Object.keys(t.mobile).length > 0)
        .map(([id]) => id),
    ),
  ),
];
