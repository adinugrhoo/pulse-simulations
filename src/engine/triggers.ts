import { getPhase } from "@/config/phases";
import type { EventOf, SimEvent, SimEventType } from "./events";
import type { MobileScreenId, TabletScreenId } from "./screens";
import type { SimState } from "./state";

export type NavEffect = {
  mobile?: MobileScreenId;
  tablet?: TabletScreenId;
};

type Trigger<T extends SimEventType> =
  | NavEffect
  | ((event: EventOf<T>, next: SimState) => NavEffect);

/**
 * THE WIRING TABLE. One entry per event: "customer does X → these screens show".
 * `next` is the state *after* the reducer ran, so conditional routing is easy.
 * Edit this file as each Figma screen lands; everything else stays untouched.
 */
export const TRIGGERS: { [T in SimEventType]?: Trigger<T> } = {
  "customer/scan-qr": { mobile: "login", tablet: "tables" },
  "customer/login": { mobile: "menu", tablet: "tables" },
  "customer/open-item": { mobile: "item-detail" },
  // adding from the cart's own suggestions keeps the customer on the cart
  "customer/add-to-cart": (_event, next) => (next.screens.mobile === "cart" ? {} : { mobile: "menu" }),
  "customer/remove-from-cart": { mobile: "cart" },
  // steppers live on the cart and on the menu rows: stay wherever the tap happened
  "customer/increment-cart-line": {},
  "customer/decrement-cart-line": {},
  "customer/open-cart": { mobile: "cart" },
  // the tablet stays on the floor: the table card just shows the bill growing
  "customer/submit-order": { mobile: "order-placed", tablet: "tables" },
  // a call shows on the floor (tag on the table, Customers Calling up top); neither device moves
  "customer/call-waiter": {},
  "customer/call-again": {},
  "customer/dismiss-call": {},
  // viewing the bill is the customer's own screen; the tablet stays on the floor
  "customer/request-bill": (_event, next) => ({
    mobile: getPhase(next.phase).features.splitBill ? "bill-loading" : "bill",
  }),
  // splitting and part-paying happen on the customer's phone; the tablet keeps the floor
  "customer/start-split": { mobile: "bill" },
  "customer/clear-split": { mobile: "bill" },
  "customer/pay-share": { mobile: "payment-processing" },
  "customer/pay-bill": { mobile: "payment-success", tablet: "tables" },

  // the table detail is a dialog rendered over the floor plan, not its own screen
  "waiter/select-table": { tablet: "tables" },
  "waiter/open-order": { tablet: "order-detail" },
  // both are fired from the order-detail dialog, which lives over `tables` —
  // routing the tablet elsewhere would unmount it mid-action
  "waiter/add-to-cart": (_event, next) => (next.screens.tablet === "pos-order" ? {} : { tablet: "tables" }),
  // "Add Order" in the order-detail dialog opens the full-screen POS order page;
  // closing it or confirming the order drops back to the floor plan, where the
  // dialog (kept alive by `waiter.openTableId`) is waiting
  "waiter/open-pos": { tablet: "pos-order" },
  "waiter/close-pos": { tablet: "tables" },
  // browsing categories and subcategories stays on the POS page
  "waiter/pos-open-category": { tablet: "pos-order" },
  "waiter/pos-close-category": {},
  "waiter/pos-pick-subcategory": {},
  "waiter/pos-schedule-info": {},
  "waiter/increment-cart-line": {},
  "waiter/decrement-cart-line": {},
  "waiter/remove-cart-line": {},
  "waiter/open-line-note": {},
  "waiter/set-line-note": {},
  "waiter/replace-cart-line": {},
  "waiter/close-order-detail": { tablet: "tables" },
  // items the waiter adds never move the customer's phone; the bill page picks them up from state
  "waiter/submit-order": { tablet: "tables" },
  "waiter/set-order-status": { mobile: "order-status", tablet: "orders" },
  // settled through Pulse: the customer's phone jumps to the fully paid receipt, but only when it is
  // their table; anyone else's payment leaves the phone where it is
  "waiter/settle-bill": (event, next) =>
    event.tableId === next.customer.tableId ? { mobile: "payment-success", tablet: "tables" } : { tablet: "tables" },
  // answered from the table tag or the calls drawer, both on the floor
  "waiter/accept-call": {},
  "waiter/complete-call": {},
};

export const resolveNav = (event: SimEvent, next: SimState): NavEffect => {
  const trigger = TRIGGERS[event.type] as Trigger<SimEventType> | undefined;
  if (!trigger) return {};
  return typeof trigger === "function"
    ? trigger(event as EventOf<SimEventType>, next)
    : trigger;
};
