import { DEFAULT_POS_TOKENS } from "@/config/global/theme";
import type { TabletTokens } from "@/theme/tokens";

/** The theme only restyles the customer's phone; the waiter tablet keeps the phase default. */
export const tokens: TabletTokens = {
  pos: DEFAULT_POS_TOKENS,
};
