"use client";

import { DEVICES } from "@/config/global";
import { registryFor } from "@/config/phases/screens";
import type { MobileScreenId } from "@/engine/screens";
import { useSim } from "@/engine/store";
import { getTheme } from "@/config/phases";
import { useMobileThemeId } from "@/theme/hooks";
import { mobileCssVars } from "@/theme/tokens";
import { TerminalIdleScreen } from "@/screens/terminal/TerminalIdleScreen";
import {
  TerminalApprovedScreen,
  TerminalProcessingScreen,
  TerminalSuccessScreen,
  TerminalTapCardScreen,
} from "@/screens/terminal/TerminalPaymentScreens";
import { DeviceFrame } from "./DeviceFrame";
import { SignalLayer } from "./SignalLayer";

/** Screens whose top edge is dark get a dark status bar (white text), as Safari tints it to the page. */
const DARK_STATUS_BAR = new Set<MobileScreenId>(["login"]);

const TERMINAL_SCREENS = {
  idle: TerminalIdleScreen,
  processing: TerminalProcessingScreen,
  "tap-card": TerminalTapCardScreen,
  done: TerminalApprovedScreen,
  success: TerminalSuccessScreen,
};

export function MobileDevice() {
  const phase = useSim((s) => s.phase);
  const terminalScreen = useSim((s) => s.terminal.screen);
  // payment mode "terminal": the phone stays up until the waiter charges with SmartPay Terminal,
  // the terminal takes its place for the payment, and the phone comes back once it is done
  const terminal = useSim((s) => s.paymentMode) === "terminal" && terminalScreen !== "idle";
  const TerminalScreen = TERMINAL_SCREENS[terminalScreen];
  const screen = useSim((s) => s.screens.mobile);
  // the sidebar's "Mobile design" can put another theme's phone screens on top of the Theme pick
  const mobileThemeId = useMobileThemeId();
  const theme = getTheme(phase, mobileThemeId);
  const Screen = registryFor("mobile", phase, mobileThemeId)[screen];

  return (
    // keyed on the device, so each swap fades the new one in
    <div key={terminal ? "terminal" : "phone"} className="animate-device-swap flex min-h-0 flex-1 flex-col">
      <DeviceFrame
        spec={terminal ? DEVICES.terminal : DEVICES.mobile}
        style={mobileCssVars(theme.mobile.tokens)}
        statusBarTone={DARK_STATUS_BAR.has(screen) ? "dark" : "light"}
      >
        {terminal ? (
          <TerminalScreen />
        ) : (
          <>
            <SignalLayer device="mobile" />
            <Screen />
          </>
        )}
      </DeviceFrame>
    </div>
  );
}
