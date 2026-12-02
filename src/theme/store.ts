import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getTheme, type PaymentMode, type PhaseId, type QrType, type ThemeId } from "@/config/phases";

/**
 * What the header has selected: the phase on screen, the QR type, the payment mode and the theme each phase shows.
 * Lives outside the sim store so a reset or a scenario replay keeps the look, and in
 * sessionStorage so a dev reload (e.g. after the Menu Studio saves a menu.json) lands
 * back on the same phase and theme.
 */
/**
 * What the POS checks dish schedules against: the real clock, or a forced answer so a
 * demo shows the unavailable state (or hides it) whatever the time is.
 */
export type ScheduleClock = "live" | "unavailable" | "available";

/**
 * Which design the customer's phone shows, per phase: "theme" follows the Theme pick,
 * "default" is the phase's own screens, any other value is a theme id whose mobile
 * screens and tokens to borrow (e.g. "sw-vibe-pro" on top of the Dark tablet).
 */
export type MobileDesign = "theme" | "default" | ThemeId;

/**
 * "prototype" is free exploration: the POS overlay and the receipt-print clip never pop up on their
 * own. "demo" is for showing the flow to an audience: both run on their triggers, and a caption under
 * the devices says what each step is.
 */
export type ViewMode = "prototype" | "demo";

type ThemeChoice = {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  byPhase: Record<PhaseId, ThemeId>;
  mobileByPhase: Record<PhaseId, MobileDesign>;
  setMobileDesign: (phaseId: PhaseId, design: MobileDesign) => void;
  scheduleClock: ScheduleClock;
  setScheduleClock: (clock: ScheduleClock) => void;
  lastPhase?: PhaseId;
  lastQrType?: QrType;
  lastPaymentMode?: PaymentMode;
  setTheme: (phaseId: PhaseId, themeId: ThemeId) => void;
  rememberPhase: (phaseId: PhaseId) => void;
  rememberQrType: (qrType: QrType) => void;
  rememberPaymentMode: (paymentMode: PaymentMode) => void;
};

export const useThemeChoice = create<ThemeChoice>()(
  persist(
    (set) => ({
      viewMode: "prototype",
      setViewMode: (viewMode) => set({ viewMode }),
      byPhase: {},
      mobileByPhase: {},
      setMobileDesign: (phaseId, design) => set((s) => ({ mobileByPhase: { ...s.mobileByPhase, [phaseId]: design } })),
      // demos show scheduled dishes blocked whatever the time; "live" is one pick away
      scheduleClock: "unavailable",
      setScheduleClock: (scheduleClock) => set({ scheduleClock }),
      setTheme: (phaseId, themeId) => set((s) => ({ byPhase: { ...s.byPhase, [phaseId]: themeId } })),
      rememberPhase: (lastPhase) => set({ lastPhase }),
      rememberQrType: (lastQrType) => set({ lastQrType }),
      rememberPaymentMode: (lastPaymentMode) => set({ lastPaymentMode }),
    }),
    {
      name: "pulse-view",
      storage: createJSONStorage(() => sessionStorage),
      // v1: schedule clock default moved to "unavailable"; drop the old "live" pick
      version: 1,
      migrate: (persisted) => ({ ...(persisted as object), scheduleClock: "unavailable" }) as ThemeChoice,
      partialize: (s) => ({
        viewMode: s.viewMode,
        byPhase: s.byPhase,
        mobileByPhase: s.mobileByPhase,
        scheduleClock: s.scheduleClock,
        lastPhase: s.lastPhase,
        lastQrType: s.lastQrType,
        lastPaymentMode: s.lastPaymentMode,
      }),
      // rehydrated from the Stage after mount, like the menu drafts
      skipHydration: true,
    },
  ),
);

/** The phase's chosen theme id, or its default. */
export const themeIdFor = (byPhase: Record<PhaseId, ThemeId>, phaseId: PhaseId): ThemeId =>
  getTheme(phaseId, byPhase[phaseId]).id;

/** Demo mode: overlays run on their triggers and captions show. Read at fire time, outside React. */
export const isDemoMode = () => useThemeChoice.getState().viewMode === "demo";

export const activeThemeId = (phaseId: PhaseId): ThemeId => themeIdFor(useThemeChoice.getState().byPhase, phaseId);
