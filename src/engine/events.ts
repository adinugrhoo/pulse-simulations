import type { CartLine, OrderStatus, SplitPlan } from "./types";
import type { MobileScreenId, TabletScreenId } from "./screens";

/**
 * Every state change in the sim goes through one of these events.
 * Customer events originate on the mobile device, waiter events on the tablet.
 */
export type SimEvent =
  /* customer (mobile) */
  | { type: "customer/scan-qr"; tableId: string }
  | { type: "customer/login"; guestName: string; guests: number }
  | { type: "customer/open-item"; itemId: string }
  | { type: "customer/add-to-cart"; line: Omit<CartLine, "lineId"> }
  | { type: "customer/remove-from-cart"; lineId: string }
  | { type: "customer/increment-cart-line"; lineId: string }
  | { type: "customer/decrement-cart-line"; lineId: string }
  | { type: "customer/open-cart" }
  | { type: "customer/submit-order" }
  | { type: "customer/call-waiter"; reason?: string }
  | { type: "customer/request-bill" }
  /** `tip`: what the guest added on the running bill, on top of what they pay. */
  | { type: "customer/pay-bill"; tip?: number }
  | { type: "customer/start-split"; plan: SplitPlan }
  | { type: "customer/clear-split" }
  | { type: "customer/pay-share"; tip?: number }
  /* waiter (tablet) */
  | { type: "waiter/select-table"; tableId: string }
  | { type: "waiter/close-order-detail" }
  | { type: "waiter/open-pos"; tableId: string }
  | { type: "waiter/close-pos" }
  | { type: "waiter/pos-open-category"; categoryId: string }
  | { type: "waiter/pos-close-category" }
  | { type: "waiter/pos-pick-subcategory"; subcategoryId: string }
  /** Opens (or, with null, closes) the schedule popover of a dish its merchant schedule blocks. */
  | { type: "waiter/pos-schedule-info"; dishId: string | null }
  | { type: "waiter/increment-cart-line"; lineId: string }
  | { type: "waiter/decrement-cart-line"; lineId: string }
  | { type: "waiter/remove-cart-line"; lineId: string }
  /** Opens (or, with null, closes) the order-note dialog for a bucket line. */
  | { type: "waiter/open-line-note"; lineId: string | null }
  /** Saves a bucket line's order note (blank clears it) and closes the dialog. */
  | { type: "waiter/set-line-note"; lineId: string; notes: string }
  | { type: "waiter/replace-cart-line"; lineId: string; line: Omit<CartLine, "lineId"> }
  | { type: "waiter/open-order"; orderId: string }
  | { type: "waiter/add-to-cart"; tableId: string; line: Omit<CartLine, "lineId"> }
  | { type: "waiter/submit-order"; tableId: string }
  | { type: "waiter/set-order-status"; orderId: string; status: OrderStatus }
  | { type: "waiter/settle-bill"; tableId: string; amount: number; method?: string; tendered?: number }
  | { type: "waiter/close-table"; tableId: string }
  | { type: "waiter/print-qr"; tableId: string }
  | { type: "waiter/open-table"; tableId: string; guests: number; guestName: string; phone: string }
  /* simulation control */
  | { type: "sim/navigate"; mobile?: MobileScreenId; tablet?: TabletScreenId }
  | { type: "sim/reset" };

export type SimEventType = SimEvent["type"];

export type EventOf<T extends SimEventType> = Extract<SimEvent, { type: T }>;
