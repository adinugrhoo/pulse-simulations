"use client";

import { getPhase, getTheme, type PhaseConfig, type ThemeConfig, type ThemeId } from "@/config/phases";
import { useSim } from "@/engine/store";
import type { MobileTokens, TabletTokens } from "./tokens";
import { themeIdFor, useThemeChoice, type MobileDesign } from "./store";

export const usePhaseConfig = (): PhaseConfig => getPhase(useSim((s) => s.phase));

export const useThemeId = () => {
  const phase = useSim((s) => s.phase);
  return useThemeChoice((s) => themeIdFor(s.byPhase, phase));
};

export const useThemeConfig = (): ThemeConfig => {
  const phase = useSim((s) => s.phase);
  const themeId = useThemeId();
  return getTheme(phase, themeId);
};

export function useTokens(device: "mobile"): MobileTokens;
export function useTokens(device: "tablet"): TabletTokens;
export function useTokens(device: "mobile" | "tablet") {
  return useThemeConfig()[device].tokens;
}

/** Theme id that doesn't exist on any phase: the registry and tokens fall back to the phase's own. */
export const PHASE_DEFAULT_MOBILE = "__phase-default__";

export const useMobileDesign = (): MobileDesign => {
  const phase = useSim((s) => s.phase);
  return useThemeChoice((s) => s.mobileByPhase?.[phase] ?? "theme");
};

/**
 * The theme whose mobile screens and tokens the phone renders: the Theme pick unless the
 * sidebar's "Mobile design" overrides it. The menu itself still follows the Theme pick.
 */
export const useMobileThemeId = (): ThemeId => {
  const themeId = useThemeId();
  const design = useMobileDesign();
  if (design === "theme") return themeId;
  if (design === "default") return PHASE_DEFAULT_MOBILE;
  return design;
};
