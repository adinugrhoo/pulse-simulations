import { produce } from "immer";
import { grandTotal, platformFee } from "./bill";
import { canCall } from "./calls";
import type { SimEvent } from "./events";
import type { SimState } from "./state";
import type { CartLine, Order, Payment, Signal, Table } from "./types";

const lineTotal = (l: CartLine) => l.unitPrice * l.qty;
const cartTotal = (lines: CartLine[]) => lines.reduce((s, l) => s + lineTotal(l), 0);

const clock = () => new Date().toTimeString().slice(0, 8);

/**
 * Whoever settles the rest of the bill at the Pulse terminal: another guest at the table, so the
 * bill detail does not show the demo login name on every payment. Tick-based so replays match,
 * and never the same name as the payment before it.
 */
const PULSE_PAYERS = ["Budi", "Siti", "Rizky", "Dewi", "Agus"];
const pulsePayer = (draft: SimState, table: Table) => {
  const last = table.payments?.[table.payments.length - 1]?.guest;
  const pool = PULSE_PAYERS.filter((n) => n !== last);
  return pool[draft.tick % pool.length];
};

/** Append a payment to a table's ledger. */
const record = (draft: SimState, table: Table, p: Omit<Payment, "id" | "time">) => {
  (table.payments ??= []).push({ ...p, id: `SP-${74584593 + draft.tick}-0${table.payments.length + 1}39`, time: clock() });
};

const tableOf = (draft: SimState, tableId?: string): Table | undefined =>
  draft.tables.find((t) => t.id === tableId);

/** Open bill = everything ordered on that table that has not been settled. */
const recalcTableBill = (draft: SimState, tableId: string) => {
  const table = tableOf(draft, tableId);
  if (!table) return;
  const open = draft.orders.filter(
    (o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid",
  );
  table.totalBill = open.length ? grandTotal(open.reduce((s, o) => s + o.total, 0)) : undefined;
};

/**
 * Dynamic QR: the customer is meant to fill in their own guest info, which the sim does not
 * model. Once a table has an order but no guest, stand in a placeholder so the guest list has one.
 */
const seedPlaceholderGuest = (draft: SimState, tableId: string) => {
  if (draft.qrType !== "dynamic") return;
  const table = tableOf(draft, tableId);
  if (!table || table.guestName) return;
  table.guestName = "Alex";
  table.phone = "+65 8123 4567";
};

const signal = (draft: SimState, s: Omit<Signal, "id" | "tick">) => {
  // one event can raise several signals (tablet toast + mobile card), so ids count within the tick
  const n = draft.signals.filter((x) => x.tick === draft.tick).length;
  draft.signals.unshift({ ...s, id: n ? `sig-${draft.tick}-${n}` : `sig-${draft.tick}`, tick: draft.tick });
  draft.signals = draft.signals.slice(0, 12);
};

/**
 * Figma 1802:12325: tablet toast + chime whenever an order is sent to the kitchen, from the guest
 * or the waiter. The table's first open order says "Starting the order" (orange); every order
 * after it says "Order updated" (Pulse green). Call after the new order is in `draft.orders`.
 */
const newOrderToast = (draft: SimState, tableId: string) => {
  const table = tableOf(draft, tableId);
  if (!table) return;
  const open = draft.orders.filter(
    (o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid",
  ).length;
  const updated = open > 1;
  signal(draft, {
    device: "tablet",
    kind: updated ? "success" : "alert",
    variant: "new-order",
    title: table.label,
    body: updated ? "Order updated" : "Starting the order",
  });
};

/**
 * Figma 809:4346 / 1053:3550: tablet toast + chime when a table pays part of its bill, and when
 * it is fully paid (straight away or by settling what a part-payment left).
 */
const paidToast = (draft: SimState, table: Table, full: boolean) => {
  signal(draft, {
    device: "tablet",
    kind: "success",
    variant: full ? "full-paid" : "partial-paid",
    title: table.label,
    body: full ? "Fully paid the bill" : "Partially paid the bill",
  });
};

/** A tip from the running bill lands on the table's gratuity, which the tablet's payment summary shows. */
const addTip = (table: Table, tip?: number) => {
  if (!tip || tip <= 0) return;
  table.tips = Math.round(((table.tips ?? 0) + tip) * 100) / 100;
};

/** Tablet toast plus the printing overlay for a table's QR receipt. */
const printQr = (draft: SimState, table: Table, toast: string) => {
  signal(draft, { device: "tablet", kind: "alert", variant: "table-open", title: table.label, body: toast });
  draft.qrPrint = { id: `print-${draft.tick}`, tableLabel: table.label, guests: table.guests };
};

/**
 * Pure domain transition. Navigation lives in triggers.ts so the "customer does X,
 * tablet shows Y" wiring stays editable in one file.
 */
export const reduce = (state: SimState, event: SimEvent): SimState =>
  produce(state, (draft) => {
    draft.tick += 1;

    switch (event.type) {
      case "customer/scan-qr": {
        draft.customer.tableId = event.tableId;
        const table = tableOf(draft, event.tableId);
        if (table && table.status === "vacant") table.status = "allocated";
        break;
      }

      case "customer/login": {
        draft.customer.loggedIn = true;
        draft.customer.guestName = event.guestName;
        const table = tableOf(draft, draft.customer.tableId);
        if (table) {
          table.status = "occupied";
          // keep the name the waiter typed when opening the table
          table.guestName = table.guestName ?? event.guestName;
          table.guests = table.guests ?? event.guests;
          table.seatedMinutes = 0;
        }
        break;
      }

      case "customer/open-item": {
        draft.customer.selectedItemId = event.itemId;
        break;
      }

      case "customer/add-to-cart": {
        draft.customer.cart.push({ ...event.line, lineId: `cl-${draft.tick}` });
        break;
      }

      case "customer/remove-from-cart": {
        draft.customer.cart = draft.customer.cart.filter((l) => l.lineId !== event.lineId);
        break;
      }

      case "customer/increment-cart-line": {
        const line = draft.customer.cart.find((l) => l.lineId === event.lineId);
        if (line) line.qty += 1;
        break;
      }

      case "customer/decrement-cart-line": {
        const line = draft.customer.cart.find((l) => l.lineId === event.lineId);
        if (line) {
          line.qty -= 1;
          if (line.qty <= 0) {
            draft.customer.cart = draft.customer.cart.filter((l) => l.lineId !== event.lineId);
          }
        }
        break;
      }

      case "customer/open-cart":
        break;

      case "customer/submit-order": {
        const tableId = draft.customer.tableId;
        if (!tableId || draft.customer.cart.length === 0) break;
        const order: Order = {
          id: `ord-${draft.tick}`,
          tableId,
          source: "customer",
          status: "submitted",
          lines: draft.customer.cart,
          placedAtTick: draft.tick,
          total: cartTotal(draft.customer.cart),
        };
        draft.orders.unshift(order);
        draft.customer.cart = [];
        draft.waiter.selectedOrderId = order.id;
        recalcTableBill(draft, tableId);
        newOrderToast(draft, tableId);
        // the first order turns a scanned (allocated) table into a seated one, so its card carries the bill
        const seated = tableOf(draft, tableId);
        if (seated && (seated.status === "allocated" || seated.status === "vacant")) {
          seated.status = "occupied";
          seated.guestName = seated.guestName ?? draft.customer.guestName ?? "Guest";
          seated.guests = seated.guests ?? 1;
          seated.seatedMinutes = seated.seatedMinutes ?? 0;
        }
        break;
      }

      case "customer/call-waiter": {
        const table = tableOf(draft, event.tableId ?? draft.customer.tableId);
        // a guest already waiting keeps their place in the queue
        if (!table || !canCall(table) || table.call?.status === "calling") break;
        table.call = { status: "calling", at: event.at };
        delete table.callDismissedAt;
        break;
      }

      case "customer/dismiss-call": {
        const table = tableOf(draft, event.tableId);
        if (!table?.call) break;
        delete table.call;
        table.callDismissedAt = event.at;
        break;
      }

      case "customer/call-again": {
        const call = tableOf(draft, event.tableId)?.call;
        if (!call) break;
        // back to red, but `at` stays so the drawer order doesn't move
        call.status = "calling";
        call.again = event.at;
        break;
      }

      case "customer/request-bill": {
        const table = tableOf(draft, draft.customer.tableId);
        if (table) table.billRequested = true;
        break;
      }

      case "customer/pay-bill": {
        const tableId = draft.customer.tableId;
        const table = tableOf(draft, tableId);
        if (!table || !tableId) break;
        const tableOrders = draft.orders.filter(
          (o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid",
        );
        const items = tableOrders.reduce((s, o) => s + o.total, 0);
        // a part-paid table settles what is left, so the full bill is what was paid and owed together
        const amount =
          table.status === "partial"
            ? Math.round(((table.paidBill ?? 0) + (table.balance ?? 0)) * 100) / 100
            : (table.totalBill ?? grandTotal(items));
        draft.customer.split = undefined;

        record(draft, table, {
          method: "Visa",
          amount: Math.round((amount - (table.status === "partial" ? (table.paidBill ?? 0) : 0)) * 100) / 100,
          // the name the waiter typed when opening the table wins over the mobile login
          guest: table.guestName ?? draft.customer.guestName ?? "Guest",
          splitType: "Full",
        });
        table.status = "billed";
        table.paidBill = amount;
        table.totalBill = undefined;
        table.balance = undefined;
        table.billRequested = false;
        table.paidAtTick = draft.tick;
        tableOrders.forEach((o) => {
          o.status = "paid";
        });
        paidToast(draft, table, true);
        addTip(table, event.tip);

        draft.customer.lastReceipt = {
          orderId: `PAY-${draft.tick}`,
          queueNumber: String(1000 + (draft.tick % 9000)),
          tableLabel: table.label,
          // items only: the receipt screen adds service and GST itself
          amount: items,
          lines: tableOrders.flatMap((o) => o.lines),
          paidAtTick: draft.tick,
          tip: event.tip || undefined,
        };
        break;
      }

      case "customer/start-split": {
        draft.customer.split = event.plan;
        break;
      }

      case "customer/clear-split": {
        draft.customer.split = undefined;
        break;
      }

      case "customer/pay-share": {
        const tableId = draft.customer.tableId;
        const table = tableOf(draft, tableId);
        const split = draft.customer.split;
        if (!table || !tableId || !split) break;
        const tableOrders = draft.orders.filter(
          (o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid",
        );
        const items = tableOrders.reduce((s, o) => s + o.total, 0);
        const wasPartial = table.status === "partial";
        const grand = wasPartial
          ? Math.round(((table.paidBill ?? 0) + (table.balance ?? 0)) * 100) / 100
          : (table.totalBill ?? grandTotal(items));
        const already = wasPartial ? (table.paidBill ?? 0) : 0;
        const share = Math.min(split.share, Math.round((grand - already) * 100) / 100);

        record(draft, table, {
          method: "Visa",
          amount: share,
          // the name typed on the split sheet is who paid this share
          guest: split.name || table.guestName || draft.customer.guestName || "Guest",
          splitType: "Custom",
        });
        table.status = "partial";
        table.paidBill = Math.round((already + share) * 100) / 100;
        table.balance = Math.round((grand - table.paidBill) * 100) / 100;
        table.totalBill = undefined;
        table.billRequested = false;
        paidToast(draft, table, false);
        addTip(table, event.tip);

        draft.customer.lastPartial = {
          orderId: `PAY-${draft.tick}`,
          tableLabel: table.label,
          items,
          grand,
          share,
          fee: platformFee(share),
          paid: table.paidBill,
          balance: table.balance,
          lines: tableOrders.flatMap((o) => o.lines),
          tick: draft.tick,
        };
        draft.customer.split = undefined;
        break;
      }

      case "waiter/select-table": {
        draft.waiter.selectedTableId = event.tableId;
        draft.waiter.openTableId = event.tableId;
        break;
      }

      case "waiter/close-order-detail": {
        draft.waiter.openTableId = undefined;
        break;
      }

      case "waiter/open-pos": {
        draft.waiter.selectedTableId = event.tableId;
        draft.waiter.openTableId = event.tableId;
        draft.waiter.pos = undefined;
        break;
      }

      case "waiter/close-pos":
        draft.waiter.pos = undefined;
        break;

      case "waiter/pos-open-category":
        draft.waiter.pos = { categoryId: event.categoryId };
        break;

      case "waiter/pos-close-category":
        draft.waiter.pos = undefined;
        break;

      case "waiter/pos-pick-subcategory":
        if (draft.waiter.pos) draft.waiter.pos.subcategoryId = event.subcategoryId;
        break;

      case "waiter/pos-schedule-info":
        if (draft.waiter.pos) draft.waiter.pos.scheduleDishId = event.dishId ?? undefined;
        break;

      case "waiter/increment-cart-line": {
        const line = draft.waiter.cart.find((l) => l.lineId === event.lineId);
        if (line) line.qty += 1;
        break;
      }

      case "waiter/decrement-cart-line": {
        draft.waiter.cart = draft.waiter.cart.flatMap((l) =>
          l.lineId !== event.lineId ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : [],
        );
        break;
      }

      case "waiter/remove-cart-line": {
        draft.waiter.cart = draft.waiter.cart.filter((l) => l.lineId !== event.lineId);
        break;
      }

      case "waiter/open-line-note":
        draft.waiter.noteLineId = event.lineId ?? undefined;
        break;

      case "waiter/set-line-note": {
        const line = draft.waiter.cart.find((l) => l.lineId === event.lineId);
        if (line) line.notes = event.notes.trim() || undefined;
        draft.waiter.noteLineId = undefined;
        break;
      }

      case "waiter/replace-cart-line": {
        const i = draft.waiter.cart.findIndex((l) => l.lineId === event.lineId);
        if (i >= 0) draft.waiter.cart[i] = { ...event.line, lineId: event.lineId };
        break;
      }

      case "waiter/open-order": {
        draft.waiter.selectedOrderId = event.orderId;
        break;
      }

      case "waiter/add-to-cart": {
        draft.waiter.selectedTableId = event.tableId;
        // the POS bucket merges repeat taps of one dish (same options, no notes) into a single line
        const sameMods = (a?: string[], b?: string[]) => (a ?? []).join("|") === (b ?? []).join("|");
        const existing = draft.waiter.cart.find(
          (l) =>
            l.itemId === event.line.itemId &&
            !l.notes &&
            !event.line.notes &&
            sameMods(l.modifiers, event.line.modifiers),
        );
        if (existing) existing.qty += event.line.qty;
        else draft.waiter.cart.push({ ...event.line, lineId: `wl-${draft.tick}` });
        break;
      }

      case "waiter/submit-order": {
        if (draft.waiter.cart.length === 0) break;
        const order: Order = {
          id: `ord-${draft.tick}`,
          tableId: event.tableId,
          source: "waiter",
          status: "accepted",
          lines: draft.waiter.cart,
          placedAtTick: draft.tick,
          total: cartTotal(draft.waiter.cart),
        };
        draft.orders.unshift(order);
        draft.waiter.cart = [];
        draft.waiter.pos = undefined;
        recalcTableBill(draft, event.tableId);
        seedPlaceholderGuest(draft, event.tableId);
        newOrderToast(draft, event.tableId);
        // no guest toast: the order list on mobile updates on its own
        break;
      }

      case "waiter/set-order-status": {
        const order = draft.orders.find((o) => o.id === event.orderId);
        if (!order) break;
        order.status = event.status;
        recalcTableBill(draft, order.tableId);
        signal(draft, {
          device: "mobile",
          kind: event.status === "rejected" ? "alert" : "info",
          title: `Order ${event.status}`,
        });
        break;
      }

      case "waiter/settle-bill": {
        const table = tableOf(draft, event.tableId);
        const settling = draft.orders.filter(
          (o) => o.tableId === event.tableId && o.status !== "rejected" && o.status !== "paid",
        );
        // paid through Pulse on the customer's own table: their phone shows the fully paid receipt
        // (a part-paid table included: the bill is only "fully paid" once this settles the rest)
        if (table && event.tableId === draft.customer.tableId) {
          draft.customer.split = undefined;
          draft.customer.lastReceipt = {
            orderId: `PAY-${draft.tick}`,
            queueNumber: String(1000 + (draft.tick % 9000)),
            tableLabel: table.label,
            // items only: the receipt screen adds service and GST itself
            amount: settling.reduce((sum, o) => sum + o.total, 0),
            lines: settling.flatMap((o) => o.lines),
            paidAtTick: draft.tick,
          };
        }
        draft.orders
          .filter((o) => o.tableId === event.tableId && o.status !== "rejected")
          .forEach((o) => {
            o.status = "paid";
          });
        if (table) {
          const before = table.status === "partial" ? (table.paidBill ?? 0) : 0;
          const amount = Math.round((event.amount - before) * 100) / 100;
          record(draft, table, {
            method: event.method ?? "Cash",
            amount,
            guest: pulsePayer(draft, table),
            splitType: "Full",
            tendered: event.tendered,
          });
          table.status = "billed";
          table.paidBill = event.amount;
          table.totalBill = undefined;
          table.billRequested = false;
          paidToast(draft, table, true);
        }
        break;
      }

      case "waiter/open-table": {
        const table = tableOf(draft, event.tableId);
        if (!table || (table.status !== "vacant" && table.status !== "allocated")) break;
        table.status = "occupied";
        table.guests = event.guests;
        // dynamic QR sends them blank: the customer fills in their own on login
        table.guestName = event.guestName || undefined;
        table.phone = event.phone || undefined;
        table.seatedMinutes = 0;
        delete table.lastSession;
        // straight into the order detail, which starts with no orders
        draft.waiter.selectedTableId = event.tableId;
        draft.waiter.openTableId = event.tableId;
        // dynamic QR in phase 2: the waiter is nudged to print the table's QR
        if (draft.qrType === "dynamic" && draft.phase === "2.0") printQr(draft, table, "Open & Print QR table");
        break;
      }

      case "waiter/accept-call": {
        const call = tableOf(draft, event.tableId)?.call;
        if (call) {
          call.status = "accepted";
          delete call.again;
        }
        break;
      }

      case "waiter/complete-call": {
        const table = tableOf(draft, event.tableId);
        if (table) delete table.call;
        break;
      }

      case "waiter/print-qr": {
        const table = tableOf(draft, event.tableId);
        if (table) printQr(draft, table, "Printing QR table");
        break;
      }

      case "waiter/close-table": {
        const table = tableOf(draft, event.tableId);
        if (table) {
          // back to idle: only the identity of the table survives
          const { id, label, section } = table;
          // a table that was paid keeps a trace of that party until the next one sits down
          const lastSession = table.status === "billed" ? { paidBill: table.paidBill ?? 0, minutesAgo: 0 } : undefined;
          Object.keys(table).forEach((k) => delete (table as Record<string, unknown>)[k]);
          Object.assign(table, { id, label, section, status: "vacant", ...(lastSession ? { lastSession } : {}) });
        }
        // the next party starts on an empty order list
        draft.orders = draft.orders.filter((o) => o.tableId !== event.tableId);
        if (draft.waiter.openTableId === event.tableId) draft.waiter.openTableId = undefined;
        if (draft.waiter.selectedTableId === event.tableId) draft.waiter.selectedTableId = undefined;
        break;
      }

      case "sim/navigate": {
        if (event.mobile) draft.screens.mobile = event.mobile;
        if (event.tablet) draft.screens.tablet = event.tablet;
        break;
      }

      case "sim/reset":
        break;
    }
  });

export { cartTotal };
