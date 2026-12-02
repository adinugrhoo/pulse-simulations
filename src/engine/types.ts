import { GLOBAL_CONFIG, type DeviceId } from "@/config/global";

export type { DeviceId };

/** One level-2 pick on a cart line (Drink: Latte) with its level-3 modifiers (Iced, 2x Fried Egg). */
export type CartChoice = {
  /** Combo group the pick belongs to; unset on a single dish's own modifiers. */
  label?: string;
  /** Unset on a single dish, where the modifiers sit directly under the dish name. */
  name?: string;
  qty: number;
  mods: { name: string; qty: number }[];
  notes?: string;
};

/** Option-sheet state, kept on the line so tapping it in the bucket can reopen the sheet as it was. */
export type SheetSnap = {
  picks: Record<string, string[]>;
  counts: Record<string, number>;
  qty: number;
  notes: string;
};

/** A combo group's pick as the POS builds it. */
export type PosChosen = {
  optionId: string;
  name: string;
  /** Price of the pick, options and quantity included. */
  price: number;
  qty: number;
  /** One line per second-level pick: "Iced", "Almond Milk", "Ice level normal"... */
  lines: string[];
  /** The same picks with their stack counts, for the bucket's modifier level. */
  mods: { name: string; qty: number }[];
  notes?: string;
  /** Sheet state behind the pick, when it came from an option sheet. */
  snap?: SheetSnap;
};

/** What the POS needs to reopen a bucket line for editing; set only on dishes with modifiers or combos. */
export type CartEdit = {
  sheet?: SheetSnap;
  combo?: { selected: Record<string, PosChosen>; notes: string };
};

export type CartLine = {
  lineId: string;
  itemId: string;
  name: string;
  unitPrice: number;
  qty: number;
  notes?: string;
  modifiers?: string[];
  /** Structured form of `modifiers` for the bucket's three-level display. */
  choices?: CartChoice[];
  edit?: CartEdit;
};

/* --------------------------------- orders -------------------------------- */

export type OrderSource = "customer" | "waiter";

export type OrderStatus =
  | "draft"
  | "submitted"
  | "accepted"
  | "preparing"
  | "served"
  | "paid"
  | "rejected";

export type Order = {
  id: string;
  tableId: string;
  source: OrderSource;
  status: OrderStatus;
  lines: CartLine[];
  /** Sequence number of the sim tick that created it — no wall-clock, keeps runs reproducible. */
  placedAtTick: number;
  total: number;
};

/* --------------------------------- tables -------------------------------- */

export type TableStatus = "vacant" | "allocated" | "occupied" | "partial" | "billed";

/**
 * A guest calling for a waiter (Phase 2.0, Figma 3221:239): red while it waits, green once
 * a waiter accepts it, gone once they mark it done.
 */
export type WaiterCall = {
  status: "calling" | "accepted";
  /** Wall-clock ms of the call, so the tablet can show how long the guest has waited. */
  at: number;
  /**
   * Wall-clock ms of the guest calling again while this call was still open. The call keeps
   * its `at`, so it keeps its place in the drawer; cleared when a waiter accepts it.
   */
  again?: number;
};

/** One payment taken against a table's bill; a table can collect several (split, part-pay, cash top-up). */
export type Payment = {
  id: string;
  /** "Visa" for the customer's phone, "Cash" when the waiter collects. */
  method: string;
  amount: number;
  guest: string;
  splitType: "Full" | "Custom";
  /** Cash only: what the customer handed over, change excluded. */
  tendered?: number;
  /** Wall-clock HH:MM:SS the payment landed. */
  time: string;
};

export type Table = {
  id: string;
  label: string;
  /** Floor section id (Phase 2.0 table management); unset on the Phase 1.0 floor plan. */
  section?: string;
  status: TableStatus;
  guestName?: string;
  guests?: number;
  /** Guest contact captured when the waiter opened the table, country code included. */
  phone?: string;
  seatedMinutes?: number;
  totalBill?: number;
  paidBill?: number;
  /** Every payment collected on this bill, oldest first. Seeded paid tables have none. */
  payments?: Payment[];
  /** Gratuity already collected on a partially paid bill; surfaced in the order detail. */
  tips?: number;
  /** Set when the customer paid more than the bill; the amount to hand back before the table closes. */
  overpaid?: number;
  /** Set only while status is "partial" — the remainder still owed. */
  balance?: number;
  /** Customer tapped "request bill" on mobile; tablet surfaces it. */
  billRequested?: boolean;
  /** A guest asked for a waiter; cleared when the waiter marks the call done or the table closes. */
  call?: WaiterCall;
  /** Wall-clock ms the guest last cancelled their call, so the floor can say so briefly. */
  callDismissedAt?: number;
  /** Vacant tables only: the party that just paid and left, kept as a hint on the floor card and the open sheet. */
  lastSession?: { paidBill: number; minutesAgo: number };
  /** Tick of the most recent full payment — TableCard blinks once when this changes. */
  paidAtTick?: number;
};

/* -------------------------------- session -------------------------------- */

/** Snapshot taken at the moment of payment — the payment-success screen reads this, not live cart/order state. */
export type Receipt = {
  orderId: string;
  queueNumber: string;
  tableLabel: string;
  amount: number;
  lines: CartLine[];
  paidAtTick: number;
  /** Tip the guest added on the running bill; not part of `amount`. */
  tip?: number;
};

/** How the customer chose to split the bill (Phase 2.0): what they pay now, before the platform fee. */
export type SplitPlan = {
  mode: "equal" | "custom";
  /** Equal split: people at the table. */
  people: number;
  /** Equal split: how many of those shares this customer pays. */
  payingFor: number;
  name: string;
  share: number;
};

/** Snapshot of a partial payment, read by the processing and partial-success screens. */
export type PartialReceipt = {
  orderId: string;
  tableLabel: string;
  items: number;
  grand: number;
  share: number;
  fee: number;
  /** Paid on the table so far, this share included. */
  paid: number;
  balance: number;
  lines: CartLine[];
  tick: number;
};

export type CustomerSession = {
  tableId?: string;
  guestName?: string;
  loggedIn: boolean;
  cart: CartLine[];
  selectedItemId?: string;
  lastReceipt?: Receipt;
  split?: SplitPlan;
  lastPartial?: PartialReceipt;
};

export type WaiterSession = {
  selectedTableId?: string;
  /** Table whose order-detail dialog is open over the floor plan; survives a trip to the POS screen. */
  openTableId?: string;
  selectedOrderId?: string;
  cart: CartLine[];
  /** Bucket line whose order-note dialog is open on the POS page. */
  noteLineId?: string;
  /**
   * POS category the waiter has open. A category with subcategories gets its own page
   * (Figma 3124:186); no `subcategoryId` means its first subcategory. `scheduleDishId` is
   * the scheduled (TBD) dish whose schedule popover is open.
   */
  pos?: { categoryId: string; subcategoryId?: string; scheduleDishId?: string };
};

/* -------------------------------- signals -------------------------------- */

/** Ephemeral cross-device signal: customer taps something, tablet flashes a badge. */
export type Signal = {
  id: string;
  device: DeviceId;
  kind: "info" | "success" | "alert";
  title: string;
  body?: string;
  /**
   * "table-open" renders the tablet's table chip + action pill instead of the plain card.
   * "new-order" is the same chip with the new-order chime: orange (kind "alert") for a table's
   * first order, Pulse green (kind "success") for every order after it.
   * "partial-paid" / "full-paid" are the mint chip with their own payment chimes.
   */
  variant?: "table-open" | "new-order" | "partial-paid" | "full-paid";
  tick: number;
};

export const currency = (value: number) => `${GLOBAL_CONFIG.currency}${value.toFixed(2)}`;
