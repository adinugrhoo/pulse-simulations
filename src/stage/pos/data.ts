import { breakdown, grandTotal } from "@/engine/bill";
import type { Order, Table } from "@/engine/types";

/**
 * What the restaurant's own POS knows about Pulse's floor. Every Pulse order lands on the POS
 * as an online order: a table with orders is a seated check there, one without is empty.
 */

/** The staff member signed in on the POS (Figma 1183:468). */
export const POS_STAFF = "Dave J.";

/** POS amounts read "$11.00", as on the Revel iPad. */
export const money = (n: number) => `$${n.toFixed(2)}`;

export const ordersOf = (orders: Order[], tableId: string) =>
  orders.filter((o) => o.tableId === tableId && o.status !== "rejected");

/** Live orders (from the guest's phone or the waiter's tablet), not the seeded history. */
export const isOnline = (o: Order) => o.placedAtTick > 0;

/**
 * Check numbers in the order each table was seated: seeded tables first in floor order, then
 * every table Pulse seats after them. "0008|DI" is check 8, dine-in.
 */
export const checkNumbers = (tables: Table[], orders: Order[]) => {
  const seated = tables
    .map((t, i) => ({ t, i, first: Math.min(...ordersOf(orders, t.id).map((o) => o.placedAtTick)) }))
    .filter((x) => Number.isFinite(x.first))
    .sort((a, b) => a.first - b.first || a.i - b.i);
  return new Map(seated.map((x, n) => [x.t.id, n + 1]));
};

export const checkLabel = (n: number) => `${String(n).padStart(4, "0")}|DI`;

/** The check's ticket: items, service charge and GST worked out the way Pulse bills them. */
export const ticketOf = (orders: Order[]) => {
  const lines = orders.flatMap((o) => o.lines);
  const items = orders.reduce((s, o) => s + o.total, 0);
  const total = grandTotal(items);
  const { service, gst } = breakdown(total);
  return {
    lines,
    service,
    subTotal: Math.round((items + service) * 100) / 100,
    tax: gst,
    total,
    count: lines.reduce((s, l) => s + l.qty, 0),
  };
};

/** "mm:ss" while a fresh check is under an hour old, "hh:mm" for tables seated a while. */
export const elapsed = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  return s < 3600 ? `${two(Math.floor(s / 60))}:${two(s % 60)}` : `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}`;
};
