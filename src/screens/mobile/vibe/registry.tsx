import type { MobileRegistry } from "@/config/types";
import { VibeBillScreen } from "./VibeBillScreen";
import { VibeCartScreen } from "./VibeCartScreen";
import { VibeItemScreen } from "./VibeItemScreen";
import { VibeLoginScreen } from "./VibeLoginScreen";
import { VibeMenuScreen } from "./VibeMenuScreen";
import { VibeOrderPlacedScreen, VibeOrderStatusScreen } from "./VibeOrderPlacedScreen";
import {
  VibeBillLoadingScreen,
  VibePaymentPartialScreen,
  VibePaymentProcessingScreen,
  VibePaymentSuccessScreen,
} from "./VibePaymentScreens";

/**
 * SW Vibe Pro (Phase 2.0 theme): every customer screen in the lokkee prototype's
 * design. Same screen ids, events and data as the default registry.
 */
export const VIBE_MOBILE_SCREENS: MobileRegistry = {
  login: VibeLoginScreen,
  menu: VibeMenuScreen,
  "item-detail": VibeItemScreen,
  cart: VibeCartScreen,
  "order-placed": VibeOrderPlacedScreen,
  "order-status": VibeOrderStatusScreen,
  bill: VibeBillScreen,
  "bill-loading": VibeBillLoadingScreen,
  "payment-processing": VibePaymentProcessingScreen,
  "payment-partial": VibePaymentPartialScreen,
  "payment-success": VibePaymentSuccessScreen,
};
